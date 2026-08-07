/**
 * Calculate Travel Impact Score Utility
 * Classifies impact into HIGH (🔴), MODERATE (🟡), or LOW (🟢) based on strict keyword rules.
 */

const HIGH_PATTERNS = /flood|cyclone|earthquake|landslide|tsunami|warning|alert|evacuation|disaster|airport closed|highway closed|emergency/i;
const MODERATE_PATTERNS = /heavy rain|snow|blizzard|strike|delay|cancellation|fog|monsoon|traffic disruption|maintenance/i;

function calculateImpact(title = '', description = '') {
  const text = `${title} ${description}`;

  if (HIGH_PATTERNS.test(text)) {
    return {
      level: 'HIGH',
      label: 'High Impact',
      color: 'red'
    };
  }

  if (MODERATE_PATTERNS.test(text)) {
    return {
      level: 'MODERATE',
      label: 'Moderate Impact',
      color: 'amber'
    };
  }

  return {
    level: 'LOW',
    label: 'Low Impact',
    color: 'emerald'
  };
}

module.exports = calculateImpact;
