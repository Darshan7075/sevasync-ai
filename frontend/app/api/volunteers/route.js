
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.volunteers);
}

export async function POST(request) {
  const db = getDB();
  const body = await request.json();
  const newVolunteer = {
    ...body,
    id: db.volunteers.length + 101,
    status: body.status || "Available",
    rating: body.rating || 5.0,
    activeTasks: 0,
    completedTasks: 0,
    avatar: body.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${body.name}`
  };
  db.volunteers.push(newVolunteer);
  saveDB(db);
  return NextResponse.json(newVolunteer);
}
