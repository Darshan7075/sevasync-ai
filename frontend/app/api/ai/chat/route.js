
import { NextResponse } from 'next/server';
import { getDB } from '../../db';

export async function POST(request) {
  const db = getDB();
  const { query } = await request.json();
  const q = query.toLowerCase();
  
  let response = {
    text: "I am monitoring the SevaSync tactical network. How can I assist with mission orchestration today?",
    data: [
      { label: "Active Reports", value: db.reports.filter(r => r.status !== 'Resolved').length },
      { label: "Available Volunteers", value: db.volunteers.filter(v => v.status === 'Available').length },
      { label: "Pending Alerts", value: db.notifications.filter(n => !n.read).length }
    ]
  };

  if (q.includes('urgent') || q.includes('critical')) {
    const urgent = db.reports.filter(r => (r.urgency === 'Critical' || r.priority === 'Critical') && r.status !== 'Resolved');
    response = {
      text: `I've identified ${urgent.length} critical incidents requiring immediate intervention.`,
      data: urgent.map(r => ({ label: r.title, value: r.area || r.location })),
      action: "View Critical Reports",
      link: "/reports"
    };
  } else if (q.includes('blood') || q.includes('shortage')) {
    const lowBlood = db.bloodInventory.filter(s => s.status === 'Critical' || s.quantity < 10);
    response = {
      text: `Alert: ${lowBlood.length} blood groups are currently at deficit levels.`,
      data: lowBlood.map(s => ({ label: `Group ${s.blood_group}`, value: `${s.quantity} units left` })),
      action: "Open Blood Bank",
      link: "/blood-bank"
    };
  } else if (q.includes('volunteer')) {
    const active = db.volunteers.filter(v => v.status === 'On Task');
    response = {
      text: `Current field strength: ${active.length} responders are actively deployed on missions.`,
      data: active.slice(0, 3).map(v => ({ label: v.name, value: v.role })),
      action: "Track Personnel",
      link: "/volunteers"
    };
  } else if (q.includes('resource') || q.includes('low')) {
    const lowRes = db.resources.filter(r => r.quantity < (r.threshold || 20));
    response = {
      text: `Our logistics scan shows ${lowRes.length} items below safety thresholds.`,
      data: lowRes.map(r => ({ label: r.name, value: `${r.quantity} ${r.unit || ''} remaining` })),
      action: "Manage Inventory",
      link: "/resources"
    };
  } else if (q.includes('impact') || q.includes('today')) {
    const resolvedCount = db.reports.filter(r => r.status === 'Resolved').length;
    const peopleHelped = db.reports.filter(r => r.status === 'Resolved').reduce((acc, r) => acc + (r.affectedPeople || 0), 0);
    response = {
      text: `Today's operational impact: ${resolvedCount} cases resolved, providing relief to approx ${peopleHelped} people.`,
      data: [
        { label: "Missions Completed", value: resolvedCount },
        { label: "Total Reach", value: peopleHelped }
      ]
    };
  }

  return NextResponse.json(response);
}
