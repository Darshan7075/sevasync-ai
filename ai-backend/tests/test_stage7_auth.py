"""
Stage 7 authentication and security unit tests for SevaSync AI.

Uses an isolated in-memory SQLite DB so production/local sevasync.db records
are never modified or deleted.
"""

from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.chdir(BACKEND_DIR)

import database
import main
import models
import schemas
import security
import auth


class TestStage7Security(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        models.Base.metadata.create_all(bind=self.engine)
        self.Session = sessionmaker(bind=self.engine)
        self.db = self.Session()
        self.previous_overrides = main.app.dependency_overrides.copy()

        def override_get_db():
            yield self.db

        main.app.dependency_overrides[database.get_db] = override_get_db

    def tearDown(self) -> None:
        main.app.dependency_overrides.clear()
        main.app.dependency_overrides.update(self.previous_overrides)
        self.db.close()
        self.engine.dispose()

    def test_bcrypt_hash_and_verify(self) -> None:
        hashed = security.hash_password("demo123")
        self.assertNotEqual(hashed, "demo123")
        self.assertTrue(security.is_bcrypt_hash(hashed))

        ok, needs_rehash = security.verify_password("demo123", hashed)
        self.assertTrue(ok)
        self.assertFalse(needs_rehash)

        ok_bad, _ = security.verify_password("wrong", hashed)
        self.assertFalse(ok_bad)

    def test_signup_hashes_password_and_login_works(self) -> None:
        user_in = schemas.UserCreate(
            name="Test Volunteer",
            email="test.vol@sevasync.com",
            password="securePassword!1",
            role="Volunteer",
        )
        created = main.signup(user_in, db=self.db)
        self.assertEqual(created.email, "test.vol@sevasync.com")
        self.assertEqual(created.status, "pending")

        stored = self.db.query(models.User).filter(models.User.email == "test.vol@sevasync.com").first()
        self.assertIsNotNone(stored)
        self.assertNotEqual(stored.password, "securePassword!1")
        self.assertTrue(security.is_bcrypt_hash(stored.password))
        stored.status = "approved"
        self.db.commit()

        logged_in = main.login(
            schemas.UserLogin(email="test.vol@sevasync.com", password="securePassword!1"),
            db=self.db,
        )
        self.assertEqual(logged_in.email, "test.vol@sevasync.com")
        self.assertTrue(logged_in.access_token)

        with self.assertRaises(HTTPException) as ctx:
            main.login(
                schemas.UserLogin(email="test.vol@sevasync.com", password="wrongPassword"),
                db=self.db,
            )
        self.assertEqual(ctx.exception.status_code, 401)

    def test_legacy_plaintext_upgrades_on_login(self) -> None:
        legacy = models.User(
            name="Legacy User",
            email="legacy@sevasync.com",
            password="oldPlainPassword",
            role="Volunteer",
            status="approved",
        )
        self.db.add(legacy)
        self.db.commit()

        main.login(
            schemas.UserLogin(email="legacy@sevasync.com", password="oldPlainPassword"),
            db=self.db,
        )
        refreshed = self.db.query(models.User).filter(models.User.email == "legacy@sevasync.com").first()
        self.assertTrue(security.is_bcrypt_hash(refreshed.password))

    def test_cors_excludes_wildcard(self) -> None:
        orig = os.environ.get("ALLOWED_ORIGINS")
        app_env = os.environ.get("APP_ENV")
        try:
            os.environ["APP_ENV"] = "development"
            os.environ["ALLOWED_ORIGINS"] = "https://sevasync.vercel.app, *, http://localhost:5173"
            origins = security.get_allowed_origins()
            self.assertNotIn("*", origins)
            self.assertIn("https://sevasync.vercel.app", origins)
            self.assertIn("http://localhost:5173", origins)
        finally:
            if orig is None:
                os.environ.pop("ALLOWED_ORIGINS", None)
            else:
                os.environ["ALLOWED_ORIGINS"] = orig
            if app_env is None:
                os.environ.pop("APP_ENV", None)
            else:
                os.environ["APP_ENV"] = app_env

    def test_production_cors_requires_https_origins(self) -> None:
        orig = os.environ.get("ALLOWED_ORIGINS")
        app_env = os.environ.get("APP_ENV")
        try:
            os.environ["APP_ENV"] = "production"
            os.environ.pop("ALLOWED_ORIGINS", None)
            with self.assertRaises(RuntimeError):
                security.get_allowed_origins()

            os.environ["ALLOWED_ORIGINS"] = "http://localhost:5173"
            with self.assertRaises(RuntimeError):
                security.get_allowed_origins()

            os.environ["ALLOWED_ORIGINS"] = "https://sevasync-ai-phi.vercel.app"
            self.assertEqual(
                security.get_allowed_origins(),
                ["https://sevasync-ai-phi.vercel.app"],
            )
        finally:
            if orig is None:
                os.environ.pop("ALLOWED_ORIGINS", None)
            else:
                os.environ["ALLOWED_ORIGINS"] = orig
            if app_env is None:
                os.environ.pop("APP_ENV", None)
            else:
                os.environ["APP_ENV"] = app_env

    def test_cors_preflight_allows_only_configured_origins(self) -> None:
        client = TestClient(main.app)
        allowed = client.options(
            "/users/login",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        self.assertEqual(allowed.status_code, 200)
        self.assertEqual(
            allowed.headers.get("access-control-allow-origin"),
            "http://localhost:5173",
        )

        rejected = client.options(
            "/users/login",
            headers={
                "Origin": "https://not-allowed.example",
                "Access-Control-Request-Method": "POST",
            },
        )
        self.assertNotIn("access-control-allow-origin", rejected.headers)

    def test_public_signup_cannot_create_admin_or_approved_user(self) -> None:
        with self.assertRaises(HTTPException) as ctx:
            main.signup(
                schemas.UserCreate(
                    name="Untrusted Admin",
                    email="untrusted@sevasync.com",
                    password="securePassword!1",
                    role="admin",
                    status="approved",
                ),
                db=self.db,
            )
        self.assertEqual(ctx.exception.status_code, 400)

        created = main.signup(
            schemas.UserCreate(
                name="Pending Volunteer",
                email="pending@sevasync.com",
                password="securePassword!1",
                role="Volunteer",
                status="approved",
            ),
            db=self.db,
        )
        self.assertEqual(created.status, "pending")
        with self.assertRaises(HTTPException) as ctx:
            main.login(
                schemas.UserLogin(email="pending@sevasync.com", password="securePassword!1"),
                db=self.db,
            )
        self.assertEqual(ctx.exception.status_code, 403)

    def test_registration_and_login_http_endpoints(self) -> None:
        client = TestClient(main.app)
        payload = {
            "name": "HTTP Test Volunteer",
            "email": "http.volunteer@sevasync.com",
            "password": "securePassword!1",
            "role": "Volunteer",
            "status": "approved",
        }

        signup_response = client.post("/users/signup", json=payload)
        self.assertEqual(signup_response.status_code, 200)
        self.assertEqual(signup_response.json()["status"], "pending")
        self.assertEqual(client.post("/users/signup", json=payload).status_code, 400)
        self.assertEqual(
            client.post(
                "/users/login",
                json={"email": payload["email"], "password": "wrongPassword"},
            ).status_code,
            401,
        )
        self.assertEqual(
            client.post(
                "/users/login",
                json={"email": payload["email"], "password": payload["password"]},
            ).status_code,
            403,
        )

        user = self.db.query(models.User).filter(models.User.email == payload["email"]).first()
        user.status = "approved"
        self.db.commit()
        login_response = client.post(
            "/users/login",
            json={"email": payload["email"], "password": payload["password"]},
        )
        self.assertEqual(login_response.status_code, 200)
        self.assertTrue(login_response.json()["access_token"])

    def test_protected_routes_require_auth_and_admin_role(self) -> None:
        client = TestClient(main.app)
        self.assertEqual(client.get("/users/me").status_code, 401)
        self.assertEqual(client.get("/analytics/stats").status_code, 401)
        self.assertEqual(
            client.post("/api/ai/assistant", json={"message": "hello"}).status_code,
            401,
        )

        volunteer = models.User(
            name="Approved Volunteer",
            email="approved@sevasync.com",
            password=security.hash_password("securePassword!1"),
            role="Volunteer",
            status="approved",
        )
        self.db.add(volunteer)
        self.db.commit()
        login_response = client.post(
            "/users/login",
            json={"email": "approved@sevasync.com", "password": "securePassword!1"},
        )
        self.assertEqual(login_response.status_code, 200)
        self.assertEqual(login_response.json()["token_type"], "bearer")
        self.assertNotIn("password", login_response.json())
        volunteer_token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {volunteer_token}"}

        self.assertEqual(client.get("/users/me", headers=headers).status_code, 200)
        self.assertEqual(client.get("/users", headers=headers).status_code, 403)
        self.assertEqual(
            client.post(
                "/resources",
                json={"type": "Water", "quantity": 5, "location": "Test"},
                headers=headers,
            ).status_code,
            403,
        )

        volunteer.status = "disabled"
        self.db.commit()
        self.assertEqual(client.get("/users/me", headers=headers).status_code, 401)

        admin = models.User(
            name="Approved Administrator",
            email="admin@sevasync.com",
            password=security.hash_password("securePassword!1"),
            role="admin",
            status="approved",
        )
        self.db.add(admin)
        self.db.commit()
        admin_token = auth.create_access_token(admin)
        admin_headers = {"Authorization": f"Bearer {admin_token}"}
        self.assertEqual(client.get("/users", headers=admin_headers).status_code, 200)
        self.assertEqual(
            client.post(
                "/resources",
                json={"type": "Water", "quantity": 5, "location": "Test"},
                headers=admin_headers,
            ).status_code,
            200,
        )

if __name__ == "__main__":
    unittest.main(verbosity=2)
