import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../db';

export async function PATCH(request, { params }) {
  const { id } = await params;
  const { status } = await request.json();
  
  const db = getDB();
  const missionIndex = db.missions.findIndex(m => m.id === parseInt(id));
  
  if (missionIndex === -1) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  db.missions[missionIndex].status = status;
  db.missions[missionIndex].updatedAt = new Date().toISOString();
  
  if (status === "Completed") {
    db.missions[missionIndex].progress = 100;
  } else if (status === "In Progress") {
    db.missions[missionIndex].progress = 50;
  } else if (status === "Dispatched") {
    db.missions[missionIndex].progress = 80;
  }

  // Add to activity logs
  db.activityLogs.unshift({
    id: Date.now(),
    type: "MISSION_UPDATE",
    title: "Task Status Updated",
    message: `Task ${id} moved to ${status}.`,
    createdAt: new Date().toISOString()
  });

  saveDB(db);
  return NextResponse.json(db.missions[missionIndex]);
}
