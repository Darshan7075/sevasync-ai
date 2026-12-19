
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';
import { analyzeReport } from '../ai_logic';

export async function GET() {
  const db = getDB();
  return NextResponse.json(db.reports);
}

export async function POST(request) {
  const db = getDB();
  const body = await request.json();
  
  const aiResult = analyzeReport(body.title, body.description);

  const newReport = {
    ...body,
    id: Date.now(),
    case_id: `CASE-${1000 + db.reports.length + 1}`,
    ...aiResult,
    status: body.status || "Awaiting Assignment",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    people_affected: body.affectedPeople || body.people_affected || 20
  };

  db.reports.push(newReport);
  
  // Add notification
  db.notifications.push({
    id: Date.now() + 1,
    type: "Critical",
    message: `New ${newReport.priority} report: ${newReport.title} at ${newReport.location || newReport.area}`,
    priority: newReport.priority === "Critical" ? "High" : "Normal",
    timestamp: new Date().toISOString(),
    read: false
  });

  saveDB(db);
  return NextResponse.json(newReport);
}
