
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../db';

export async function GET(request, { params }) {
  const { id } = params;
  const db = getDB();
  const report = db.reports.find(r => r.id == id || r.case_id == id);
  if (!report) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(report);
}

export async function PATCH(request, { params }) {
  const { id } = params;
  const db = getDB();
  const body = await request.json();
  const index = db.reports.findIndex(r => r.id == id || r.case_id == id);
  
  if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  
  db.reports[index] = { ...db.reports[index], ...body, updatedAt: new Date().toISOString() };
  saveDB(db);
  return NextResponse.json(db.reports[index]);
}

export async function DELETE(request, { params }) {
  const { id } = params;
  const db = getDB();
  db.reports = db.reports.filter(r => r.id != id && r.case_id != id);
  saveDB(db);
  return NextResponse.json({ success: true });
}
