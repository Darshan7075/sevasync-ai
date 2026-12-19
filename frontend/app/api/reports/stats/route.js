import { NextResponse } from 'next/server';
import { reportService } from '../../../lib/reportService';

export async function GET() {
  const stats = reportService.getStats();
  
  // Adding AI Insights to the stats response
  const reports = reportService.getReports();
  
  // Logic for AI insights
  const areas = {};
  const issues = {};
  reports.forEach(r => {
    areas[r.area] = (areas[r.area] || 0) + 1;
    issues[r.issue_type] = (issues[r.issue_type] || 0) + 1;
  });

  const mostAffectedArea = Object.entries(areas).sort((a,b) => b[1] - a[1])[0][0];
  const mostCommonIssue = Object.entries(issues).sort((a,b) => b[1] - a[1])[0][0];
  const criticalPending = reports.filter(r => r.priority === 'Critical' && r.status === 'Pending').length;

  const aiInsights = {
    mostAffectedArea,
    mostCommonIssue,
    criticalPendingCount: criticalPending,
    resourceShortageWarning: criticalPending > 5 ? "Critical shortage of medical supplies in " + mostAffectedArea : "Resources currently adequate",
    recommendedNextAction: "Deploy mobile medical units to " + mostAffectedArea + " immediately."
  };

  return NextResponse.json({ ...stats, aiInsights });
}
