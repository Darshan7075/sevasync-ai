import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function POST(request) {
  const db = getDB();
  const { caseId, volunteerId } = await request.json();
  
  const caseIdx = db.cases.findIndex(c => c.caseId === caseId);
  const volIdx = db.volunteers.findIndex(v => v.id === volunteerId);

  if (caseIdx === -1 || volIdx === -1) {
    return NextResponse.json({ error: "Case or Volunteer not found" }, { status: 404 });
  }

  const volunteer = db.volunteers[volIdx];
  const targetCase = db.cases[caseIdx];

  // Update Case
  targetCase.assignedVolunteer = volunteer.name;
  targetCase.status = "Task"; // Moves from Alert/Report to Task
  targetCase.updatedAt = new Date().toISOString();

  // Update Volunteer
  volunteer.status = "Busy";
  volunteer.currentCaseId = caseId;

  // Log Activity
  db.activityLogs.unshift({
    id: Date.now(),
    type: "VOLUNTEER_ASSIGNED",
    title: "Team Dispatched",
    message: `${volunteer.name} assigned to ${caseId} (${targetCase.location}).`,
    createdAt: new Date().toISOString()
  });

  saveDB(db);
  return NextResponse.json({ success: true, case: targetCase });
}
