from __future__ import annotations

from getpass import getpass

import models
from database import SessionLocal
from security import hash_password


def main() -> None:
    name = input("Administrator name: ").strip()
    email = input("Administrator email: ").strip().lower()
    password = getpass("Administrator password (12+ characters): ")
    confirmation = getpass("Confirm password: ")

    if not name or "@" not in email:
        raise SystemExit("A name and valid email address are required.")
    if len(password) < 12:
        raise SystemExit("Administrator passwords must be at least 12 characters.")
    if password != confirmation:
        raise SystemExit("Passwords do not match.")

    db = SessionLocal()
    try:
        if db.query(models.User).filter(models.User.email == email).first():
            raise SystemExit("That email already has an account; no changes were made.")
        admin = models.User(
            name=name,
            email=email,
            password=hash_password(password),
            role="admin",
            status="approved",
        )
        db.add(admin)
        db.commit()
        print("Administrator account created.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
