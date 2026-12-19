
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../db';

export async function GET(request, { params }) {
  const { id } = params;
  const db = getDB();
  const volunteer = db.volunteers.find(v => v.id == id);
  if (!volunteer) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(volunteer);
}

export async function PATCH(request, { params }) {
  const { id } = params;
  const db = getDB();
  const body = await request.json();
  const index = db.volunteers.findIndex(v => v.id == id);
  if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  db.volunteers[index] = { ...db.volunteers[index], ...body };
  saveDB(db);
  return NextResponse.json(db.volunteers[index]);
}
