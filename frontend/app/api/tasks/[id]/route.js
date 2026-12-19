
import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../../db';

export async function GET(request, { params }) {
  const { id } = params;
  const db = getDB();
  const task = db.tasks.find(t => t.id == id || t.case_id == id);
  if (!task) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(task);
}

export async function PATCH(request, { params }) {
  const { id } = params;
  const db = getDB();
  const body = await request.json();
  const index = db.tasks.findIndex(t => t.id == id || t.case_id == id);
  
  if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  
  db.tasks[index] = { ...db.tasks[index], ...body };

  // Sync back to report status if needed
  const reportIndex = db.reports.findIndex(r => r.id === db.tasks[index].reportId);
  if (reportIndex !== -1) {
    if (body.status === 'Completed') db.reports[reportIndex].status = "Resolved";
    else if (body.status === 'In Progress') db.reports[reportIndex].status = "In Progress";
  }

  // Update volunteer status if needed
  if (body.status === 'Completed') {
    const volIndex = db.volunteers.findIndex(v => v.id === db.tasks[index].volunteerId);
    if (volIndex !== -1) {
      db.volunteers[volIndex].status = "Available";
      db.volunteers[volIndex].activeTasks = Math.max(0, (db.volunteers[volIndex].activeTasks || 1) - 1);
      db.volunteers[volIndex].completedTasks = (db.volunteers[volIndex].completedTasks || 0) + 1;
    }
    
    db.notifications.push({
      id: Date.now(),
      type: "System",
      message: `Mission ${db.tasks[index].case_id} completed.`,
      priority: "Normal",
      timestamp: new Date().toISOString(),
      read: false
    });
  }

  saveDB(db);
  return NextResponse.json(db.tasks[index]);
}
