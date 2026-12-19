import { NextResponse } from 'next/server';
import { getDB } from '../../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.bloodInventory || []);
}
