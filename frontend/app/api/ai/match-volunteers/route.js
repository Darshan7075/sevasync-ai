
import { NextResponse } from 'next/server';
import { getDB } from '../../db';
import { scoreVolunteer } from '../../ai_logic';

export async function POST(request) {
  const db = getDB();
  const { reportId } = await request.json();
  
  const report = db.reports.find(r => r.id === reportId || r.case_id === reportId);
  if (!report) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }

  const matches = db.volunteers.map(v => {
    const scoring = scoreVolunteer(v, report);
    return {
      ...v,
      matchScore: scoring.total,
      matchedSkills: scoring.matchedSkills,
      distance: scoring.distance,
      reason: scoring.total > 80 ? "Exceptional match based on skills and proximity." : "Qualified responder available nearby."
    };
  })
  .sort((a, b) => b.matchScore - a.matchScore)
  .slice(0, 3);

  // Add badge to the best match
  if (matches.length > 0) {
    matches[0].bestMatch = true;
  }

  return NextResponse.json(matches);
}
