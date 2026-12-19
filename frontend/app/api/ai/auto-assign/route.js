
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../db';
import { scoreVolunteer } from '../../ai_logic';

export async function POST(request) {
  const db = getDB();
  const { reportId } = await request.json();
  
  const reportIndex = db.reports.findIndex(r => r.id === reportId || r.case_id === reportId);
  if (reportIndex === -1) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }

  const report = db.reports[reportIndex];
  
  // Find best available volunteer
  const availableVols = db.volunteers.filter(v => v.status === 'Available');
  if (availableVols.length === 0) {
    return NextResponse.json({ error: 'No available volunteers' }, { status: 400 });
  }

  const scoredVols = availableVols.map(v => ({
    volunteer: v,
    score: scoreVolunteer(v, report).total
  })).sort((a, b) => b.score - a.score);

  const bestMatch = scoredVols[0].volunteer;

  // Perform assignment
  db.reports[reportIndex].status = "Assigned";
  db.reports[reportIndex].assignedVolunteerId = bestMatch.id;
  db.reports[reportIndex].updatedAt = new Date().toISOString();

  // Update volunteer
  const volIndex = db.volunteers.findIndex(v => v.id === bestMatch.id);
  db.volunteers[volIndex].status = "On Task";
  db.volunteers[volIndex].activeTasks = (db.volunteers[volIndex].activeTasks || 0) + 1;

  // Create Task
  const newTask = {
    id: Date.now(),
    reportId: report.id,
    case_id: report.case_id,
    volunteerId: bestMatch.id,
    volunteerIds: [bestMatch.id],
    status: "In Progress",
    mission_stage: "Assigned",
    currentStep: "Assigned",
    progress: 25,
    startedAt: new Date().toISOString(),
    updates: [
      { id: 1, timestamp: new Date().toISOString(), message: "AI Auto-assigned best responder.", icon: "bolt" }
    ]
  };
  db.tasks.push(newTask);

  // Add Notification
  db.notifications.push({
    id: Date.now() + 1,
    type: "Deployment",
    message: `AI Auto-assigned ${bestMatch.name} to ${report.case_id}`,
    priority: "Normal",
    timestamp: new Date().toISOString(),
    read: false
  });

  // Add Activity Log
  db.activityLogs.push({
    id: Date.now() + 2,
    action: "AUTO_ASSIGN",
    message: `Mission ${report.case_id} assigned to ${bestMatch.name}`,
    timestamp: new Date().toISOString()
  });

  saveDB(db);

  return NextResponse.json({
    report: db.reports[reportIndex],
    task: newTask,
    volunteer: db.volunteers[volIndex],
    message: `Tactical optimization complete. ${bestMatch.name} has been deployed to ${report.area}.`
  });
}
