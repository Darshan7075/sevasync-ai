
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.tasks);
}

export async function POST(request) {
  const db = getDB();
  const body = await request.json();
  const newTask = {
    ...body,
    id: Date.now(),
    status: body.status || "In Progress",
    progress: body.progress || 0,
    startedAt: new Date().toISOString()
  };
  db.tasks.push(newTask);
  saveDB(db);
  return NextResponse.json(newTask);
}
