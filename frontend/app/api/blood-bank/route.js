
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.bloodInventory);
}

export async function PATCH(request) {
  const db = getDB();
  const body = await request.json();
  const index = db.bloodInventory.findIndex(b => b.bloodGroup === body.bloodGroup);
  if (index !== -1) {
    db.bloodInventory[index] = { ...db.bloodInventory[index], ...body };
    saveDB(db);
    return NextResponse.json(db.bloodInventory[index]);
  }
  return NextResponse.json({ error: 'Not found' }, { status: 404 });
}
