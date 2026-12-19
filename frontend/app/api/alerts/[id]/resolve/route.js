import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function PATCH(request, { params }) {
  const db = getDB();
  const { id } = params; // This is the caseId
  
  const caseIdx = db.cases.findIndex(c => c.caseId === id);
  if (caseIdx === -1) {
    return NextResponse.json({ error: "Case not found" }, { status: 404 });
  }

  const targetCase = db.cases[caseIdx];
  targetCase.status = "Resolved";
  targetCase.updatedAt = new Date().toISOString();

  // If there was a volunteer assigned, make them available again
  if (targetCase.assignedVolunteer) {
    const volIdx = db.volunteers.findIndex(v => v.name === targetCase.assignedVolunteer);
    if (volIdx !== -1) {
      db.volunteers[volIdx].status = "Available";
      db.volunteers[volIdx].currentCaseId = null;
    }
  }

  db.activityLogs.unshift({
    id: Date.now(),
    type: "CASE_RESOLVED",
    title: "Mission Resolved",
    message: `${id} has been marked as resolved and closed.`,
    createdAt: new Date().toISOString()
  });

  saveDB(db);
  return NextResponse.json({ success: true, case: targetCase });
}
