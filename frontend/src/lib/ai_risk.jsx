/**
 * AI Risk Prediction Engine (Rule-based for Demo)
 */
export function predictRisk(report) {
  const type = (report.category || report.title || "").toLowerCase();
  const people = parseInt(report.peopleAffected || 0);
  const description = (report.description || "").toLowerCase();

  let severity = "Medium";
  let explanation = "Standard monitoring recommended.";

  // Rule 1: Flood + High Urgency + affected people > 50 = Critical
  if (type.includes("flood") && people > 50) {
    severity = "Critical";
    explanation = "Critical: Large scale flood impact detected. High risk of life loss. Immediate rescue required.";
  }
  
  // Rule 2: Medical + no volunteer nearby (simulated by high impact or specific keywords)
  else if (type.includes("medical") && (people > 10 || description.includes("emergency"))) {
    severity = "High";
    explanation = "High Risk: Medical emergency cluster detected. Specialist medical volunteers required immediately.";
  }

  // Rule 3: Food shortage + low stock (simulated)
  else if (type.includes("food") || type.includes("water")) {
    severity = "High";
    explanation = "Escalated: Essential resource shortage affecting significant population. Resource depletion imminent.";
  }

  // Rule 4: Critical keywords
  else if (description.includes("trapped") || description.includes("unconscious") || description.includes("collapsed")) {
    severity = "Critical";
    explanation = "Life Threatening: AI detected keywords indicating immediate danger to life.";
  }

  return { severity, explanation };
}
