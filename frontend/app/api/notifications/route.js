
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.notifications);
}

export async function PATCH(request, { params }) {
  const db = getDB();
  const body = await request.json();
  if (body.allRead) {
    db.notifications = db.notifications.map(n => ({ ...n, read: true }));
    saveDB(db);
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}
