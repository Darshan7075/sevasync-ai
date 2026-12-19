
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.resources);
}

export async function POST(request) {
  const db = getDB();
  const body = await request.json();
  const newItem = { ...body, id: Date.now() };
  db.resources.push(newItem);
  saveDB(db);
  return NextResponse.json(newItem);
}
