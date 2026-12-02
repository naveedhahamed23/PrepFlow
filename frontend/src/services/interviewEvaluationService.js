import interviewService from "./interviewService";

const interviewEvaluationService = {
  evaluateInterview: (sessionId) => interviewService.completeInterview(sessionId),
};

export default interviewEvaluationService;
