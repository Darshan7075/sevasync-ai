import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.activityLogs?.filter(l => l.action?.includes('BLOOD') || l.action?.includes('DONOR')) || []);
}

export async function POST(request) {
  const data = await request.json();
  const db = getDB();
  const newLog = {
    ...data,
    id: Date.now(),
    timestamp: new Date().toISOString()
  };
  db.activityLogs.push(newLog);
  saveDB(db);
  return NextResponse.json(newLog);
}
