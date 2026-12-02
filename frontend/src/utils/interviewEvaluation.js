function scoreValue(value) {
  if (Number.isInteger(value) && value >= 0 && value <= 100) return value;
  if (typeof value === "string" && /^\d{1,3}$/.test(value.trim())) {
    const parsed = Number(value);
    if (parsed >= 0 && parsed <= 100) return parsed;
  }
  return null;
}

function stringList(value) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string").map((item) => item.trim()) : [];
}

export function normalizeInterviewEvaluation(value) {
  let evaluation = value;
  if (typeof evaluation === "string") {
    try {
      evaluation = JSON.parse(evaluation);
    } catch {
      return null;
    }
  }
  if (!evaluation || typeof evaluation !== "object" || Array.isArray(evaluation)) return null;

  const categories = Array.isArray(evaluation.categories)
    ? evaluation.categories.map((category) => ({
      name: category?.name || category?.category || "",
      score: scoreValue(category?.score),
      evidence: category?.evidence || category?.explanation || "",
    }))
    : [];
  const questionFeedback = Array.isArray(evaluation.questionFeedback)
    ? evaluation.questionFeedback.map((item) => ({
      question: item?.question || "",
      answer: item?.answer || "",
      score: scoreValue(item?.score),
      whatWorked: item?.whatWorked || item?.what_worked || "",
      improvement: item?.improvement || "",
      suggestedResponse: item?.suggestedResponse || item?.suggested_response || "",
    }))
    : [];

  return {
    overallScore: scoreValue(evaluation.overallScore ?? evaluation.overall_score ?? evaluation.score),
    summary: typeof evaluation.summary === "string" ? evaluation.summary.trim() : "",
    categories,
    strengths: stringList(evaluation.strengths),
    improvements: stringList(evaluation.improvements),
    focusAreas: stringList(evaluation.focusAreas ?? evaluation.focus_areas),
    questionFeedback,
  };
}

export function hasCompleteInterviewEvaluation(evaluation, answerCount) {
  if (!evaluation
      || evaluation.overallScore === null
      || !evaluation.summary
      || evaluation.categories.length < 3
      || evaluation.categories.some((category) => !category.name || category.score === null || !category.evidence)
      || !evaluation.strengths.length
      || evaluation.strengths.some((item) => !item)
      || !evaluation.improvements.length
      || evaluation.improvements.some((item) => !item)
      || !evaluation.focusAreas.length
      || evaluation.focusAreas.some((item) => !item)
      || evaluation.questionFeedback.length !== answerCount) {
    return false;
  }
  return evaluation.questionFeedback.every((item) =>
    item.question && item.answer && item.score !== null && item.whatWorked && item.improvement);
}
