/**
 * Smart Volunteer Matching Engine (Frontend Logic)
 * Scoring rules:
 * - Skill match: +40
 * - Nearby location: +25
 * - Available now: +20
 * - Language match: +10
 * - Has transport: +5
 * - High reputation: +10
 */

export function calculateMatchScore(volunteer, task) {
  let score = 0;
  const reasons = [];

  // 1. Skill Match (+40)
  const volSkills = (volunteer.skill || 'general').toLowerCase().split(',').map(s => s.trim());
  const reqSkill = (task.required_skill || task.issue_type || 'general').toLowerCase();
  
  if (volSkills.includes(reqSkill)) {
    score += 40;
    reasons.push('Exact skill match');
  } else if (volSkills.includes('general') || volSkills.some(s => reqSkill.includes(s))) {
    score += 20;
    reasons.push('Partial skill match');
  }

  // 2. Location Match (+25)
  if (volunteer.area === task.area) {
    score += 25;
    reasons.push('Same location');
  } else {
    score += 5;
    reasons.push('Local deployment');
  }

  // 3. Availability (+20)
  const volAvail = (volunteer.availability || 'available').toLowerCase();
  if (volAvail === 'available' || volAvail === 'am' || volAvail === 'pm' || volAvail === 'both') {
    score += 20;
    reasons.push('Currently available');
  }

  // 4. Reputation & Reliability (+15)
  const rating = parseFloat(volunteer.rating || 0);
  if (rating >= 4.5) {
    score += 15;
    reasons.push('Top-rated volunteer');
  } else if (rating >= 4.0) {
    score += 10;
    reasons.push('Highly rated');
  }

  // 7. Sensitive Preference (Gender)
  if (task.gender_preference && task.gender_preference !== 'Any') {
    if (volunteer.gender === task.gender_preference) {
      score += 5;
      reasons.push('Gender match');
    } else {
      score -= 20; // Soft penalty for mismatch in sensitive tasks
    }
  }

  return {
    score: Math.min(100, score),
    reasons
  };
}

export function findTopMatches(volunteers, task, limit = 5) {
  return volunteers
    .map(v => {
      const match = calculateMatchScore(v, task);
      return {
        ...v,
        matchScore: match.score,
        matchReasons: match.reasons
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}
