import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.bloodRequests);
}

export async function POST(request) {
  try {
    const data = await request.json();
    const db = getDB();
    
    const newRequest = {
      ...data,
      id: Date.now(),
      status: data.status || 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    db.bloodRequests.push(newRequest);
    saveDB(db);
    
    return NextResponse.json(newRequest);
  } catch (err) {
    return NextResponse.json({ error: "Failed to create request" }, { status: 500 });
  }
}
