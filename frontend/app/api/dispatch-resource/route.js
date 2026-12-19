import { NextResponse } from 'next/server';
import { getDB, saveDB } from '../db';

export async function POST(request) {
  const db = getDB();
  const { caseId, resourceId, quantity } = await request.json();
  
  const caseIdx = db.cases.findIndex(c => c.caseId === caseId);
  const resIdx = db.inventory.findIndex(r => r.id === resourceId);

  if (caseIdx === -1 || resIdx === -1) {
    return NextResponse.json({ error: "Case or Resource not found" }, { status: 404 });
  }

  const resource = db.inventory[resIdx];
  const targetCase = db.cases[caseIdx];

  if (resource.available < quantity) {
    return NextResponse.json({ error: "Insufficient stock" }, { status: 400 });
  }

  // Update Inventory
  resource.available -= quantity;
  resource.status = resource.available <= resource.minRequired ? "Low" : "Stable";
  if (resource.available <= 0) resource.status = "Critical";

  // Update Case
  if (!targetCase.resourcesDispatched) targetCase.resourcesDispatched = [];
  targetCase.resourcesDispatched.push({ item: resource.name, quantity, timestamp: new Date().toISOString() });
  targetCase.status = "In Progress"; // Moves to In Progress after resource dispatch
  targetCase.updatedAt = new Date().toISOString();

  // Log Activity
  db.activityLogs.unshift({
    id: Date.now(),
    type: "RESOURCE_DISPATCH",
    title: "Resources Dispatched",
    message: `${quantity} ${resource.unit} of ${resource.name} sent to ${caseId}.`,
    createdAt: new Date().toISOString()
  });

  saveDB(db);
  return NextResponse.json({ success: true, case: targetCase });
}
