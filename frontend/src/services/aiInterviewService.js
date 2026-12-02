import interviewService from "./interviewService";

const aiInterviewService = {
  start: (config) => interviewService.startInterview(config),
  submitAnswer: (sessionId, answer, requestId) =>
    interviewService.submitAnswer(sessionId, answer, requestId),
  submitVoiceAnswer: (sessionId, audio, requestId) =>
    interviewService.submitVoiceAnswer(sessionId, audio, requestId),
  transcribeAudio: (sessionId, audio) =>
    interviewService.transcribeAudio(sessionId, audio),
};

export default aiInterviewService;
