
// AI Logic Engine for SevaSyncAI

/**
 * Detects report priority based on title and description keywords.
 * @param {string} title 
 * @param {string} description 
 */
export function analyzeReport(title, description) {
  const text = (title + " " + description).toLowerCase();
  
  const criticalTerms = ['urgent', 'emergency', 'critical', 'medical', 'accident', 'fire', 'flood', 'blood', 'child', 'elderly', 'rescue'];
  const highTerms = ['food', 'water', 'medicine', 'shelter', 'women safety', 'shortage'];
  const mediumTerms = ['education', 'supplies', 'support', 'awareness'];

  let priority = "Low";
  let score = 30 + Math.floor(Math.random() * 10);
  let reason = "Standard community support request.";
  let suggestedAction = "Log and monitor for volunteer availability.";

  if (criticalTerms.some(term => text.includes(term))) {
    priority = "Critical";
    score = 90 + Math.floor(Math.random() * 10);
    reason = "Life-threatening or critical emergency keywords detected.";
    suggestedAction = "Immediate mobilization of nearest specialized team.";
  } else if (highTerms.some(term => text.includes(term))) {
    priority = "High";
    score = 70 + Math.floor(Math.random() * 15);
    reason = "Essential resource shortage or safety concern identified.";
    suggestedAction = "Dispatch relief kits and verify site safety.";
  } else if (mediumTerms.some(term => text.includes(term))) {
    priority = "Medium";
    score = 50 + Math.floor(Math.random() * 15);
    reason = "Service support or supply need identified.";
    suggestedAction = "Assign logistics volunteer for supply delivery.";
  }

  return { priority, urgencyScore: score, reason, suggestedAction };
}

/**
 * Scores a volunteer against a report based on several factors.
 */
export function scoreVolunteer(volunteer, report) {
  let score = 0;
  const details = {
    skillMatch: 0,
    distance: 0,
    availability: 0,
    workload: 0,
    rating: 0
  };

  // 1. Skill Match (max 40)
  const reportSkills = report.requiredSkills || [report.category];
  const matchedSkills = volunteer.skills.filter(s => 
    reportSkills.some(rs => rs.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(rs.toLowerCase()))
  );
  details.skillMatch = Math.min(40, matchedSkills.length * 20);
  score += details.skillMatch;

  // 2. Distance (max 25)
  // Simulate distance if not present
  const dist = volunteer.distanceKm || (Math.random() * 10);
  if (dist < 2) details.distance = 25;
  else if (dist < 5) details.distance = 15;
  else if (dist < 10) details.distance = 5;
  score += details.distance;

  // 3. Availability (max 15)
  if (volunteer.status === 'Available' || volunteer.availability === 'Available') details.availability = 15;
  else details.availability = 0;
  score += details.availability;

  // 4. Workload (max 10)
  const activeTasks = volunteer.activeTasks || (volunteer.status === 'On Task' ? 1 : 0);
  if (activeTasks === 0) details.workload = 10;
  else if (activeTasks === 1) details.workload = 5;
  score += details.workload;

  // 5. Rating (max 10)
  details.rating = Math.min(10, (volunteer.rating || 4) * 2);
  score += details.rating;

  return {
    total: score,
    details,
    matchedSkills,
    distance: dist.toFixed(1)
  };
}

/**
 * Gets next action based on current task step.
 */
export function getNextAction(step) {
  const flow = {
    'Awaiting Assignment': { action: 'Assign best volunteer', next: 'Assigned' },
    'Assigned': { action: 'Confirm volunteer', next: 'Volunteer Confirmed' },
    'Volunteer Confirmed': { action: 'Dispatch resources', next: 'Resource Dispatched' },
    'Resource Dispatched': { action: 'Start on-site action', next: 'On-site Action' },
    'On-site Action': { action: 'Mark complete', next: 'Completed' },
    'Completed': { action: 'Close case', next: 'Closed' }
  };
  return flow[step] || { action: 'Review case', next: 'Awaiting Assignment' };
}
