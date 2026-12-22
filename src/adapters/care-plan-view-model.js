const list = value =>
  Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.trim()) : [];

const uniqueStrings = values => [...new Set(values.flatMap(list))];

const namedStatements = (concerns, statementKey) => {
  const statements = concerns.flatMap(concern =>
    list(concern?.statements?.[statementKey]).map(statement => ({
      displayName: concern?.display_name || concern?.concern_id || '',
      statement,
    }))
  );
  return statements.filter(
    (item, index) =>
      statements.findIndex(
        candidate =>
          candidate.displayName === item.displayName && candidate.statement === item.statement
      ) === index
  );
};

/**
 * Joins the care-report and recommendation API responses for Step 4.
 * All prose and product data remain untouched so the API response language is
 * the language shown to the user.
 */
export const buildCarePlanViewModel = (careReport, recommendations) => {
  const reportConcerns = Array.isArray(careReport?.concerns) ? careReport.concerns : [];
  const concernsById = new Map(reportConcerns.map(concern => [concern?.concern_id, concern]));
  const routines = [
    ['morning', Array.isArray(recommendations?.morning) ? recommendations.morning : []],
    ['evening', Array.isArray(recommendations?.evening) ? recommendations.evening : []],
    [
      'special_care',
      Array.isArray(recommendations?.special_care) ? recommendations.special_care : [],
    ],
  ];
  const stepsByConcernId = new Map();

  routines.forEach(([routineId, steps]) => {
    steps.forEach(step => {
      (Array.isArray(step?.covered_concerns) ? step.covered_concerns : []).forEach(concernId => {
        const current = stepsByConcernId.get(concernId) || [];
        current.push({ routineId, step });
        stepsByConcernId.set(concernId, current);
      });
    });
  });

  // Advice can arrive without a separate product catalog. In this case,
  // preserve the report's order and assigned severity, without inventing a routine.
  const priorities = Array.isArray(recommendations?.priority_concerns)
    ? recommendations.priority_concerns
    : reportConcerns
        .filter(item => item?.concern_id)
        .map(item => ({
          concern_id: item.concern_id,
          severity: item.assessment?.severity ?? item.severity,
        }));
  const priorityConcerns = priorities.map(priority => ({
    ...priority,
    concern: concernsById.get(priority?.concern_id) || null,
    linkedSteps: stepsByConcernId.get(priority?.concern_id) || [],
  }));
  const priorityIds = new Set(priorityConcerns.map(item => item.concern_id));
  const unprioritizedConcerns = reportConcerns
    .filter(concern => concern?.concern_id && !priorityIds.has(concern.concern_id))
    .map(concern => ({
      ...concern,
      linkedSteps: stepsByConcernId.get(concern.concern_id) || [],
    }));
  const relevantConcerns = priorityConcerns.map(item => item.concern).filter(Boolean);

  return {
    careReport,
    recommendations,
    language: careReport?.language || null,
    reportStatus: careReport?.status || null,
    recommendationStatus: recommendations?.status || null,
    priorityConcerns,
    unprioritizedConcerns,
    morning: routines[0][1],
    evening: routines[1][1],
    specialCare: routines[2][1],
    generalCare: uniqueStrings(relevantConcerns.map(item => item?.statements?.general_care)),
    dailyCare: uniqueStrings(relevantConcerns.map(item => item?.statements?.daily_care)),
    professionalEvaluation: uniqueStrings(
      relevantConcerns.map(item => item?.statements?.professional_evaluation)
    ),
    useLimitations: uniqueStrings(relevantConcerns.map(item => item?.statements?.use_limitation)),
    allProfessionalEvaluations: namedStatements(reportConcerns, 'professional_evaluation'),
    allUseLimitations: namedStatements(reportConcerns, 'use_limitation'),
  };
};

export function isProductUrl(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
