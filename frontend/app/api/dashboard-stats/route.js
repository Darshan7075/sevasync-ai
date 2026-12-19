import { NextResponse } from 'next/server';
import { getDB } from '../db';

export async function GET() {
  const db = getDB();
  const cases = db.cases || [];
  
  const stats = {
    totalCases: cases.length,
    activeCases: cases.filter(c => c.status !== "Resolved").length,
    criticalCases: cases.filter(c => c.severity === "Critical" && c.status !== "Resolved").length,
    resolvedCases: cases.filter(c => c.status === "Resolved").length,
    availableVolunteers: db.volunteers.filter(v => v.status === "Available").length,
    totalVolunteers: db.volunteers.length,
    availableResources: db.inventory.reduce((acc, item) => acc + (item.available || 0), 0),
    avgResponseTime: "4.2m" // Mocked for demo
  };

  return NextResponse.json(stats);
}
