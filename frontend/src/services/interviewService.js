import api from "./api";

const requestOptions = { timeout: 120000 };
const generationRequestOptions = { ...requestOptions, timeout: 240_000 };
const transcriptionRequestOptions = { ...requestOptions, timeout: 240_000 };

const interviewService = {
  getHistory: () => api.get("/interviews/history", requestOptions),
  getPerformanceTrend: () => api.get("/interviews/performance", requestOptions),
  startInterview: (config) => api.post("/interviews", config, generationRequestOptions),
  createSession: (config) => api.post("/interviews", config, generationRequestOptions),
  getSession: (id) => api.get(`/interviews/${id}`, requestOptions),
  submitAnswer: (id, text, requestId) =>
    api.post(`/interviews/${id}/turns`, { text, requestId }, generationRequestOptions),
  submitVoiceAnswer: (id, audio, requestId) => {
    const formData = new FormData();
    formData.append("audio", audio, audioFileName(audio));
    formData.append("requestId", requestId);
    return api.post(`/interviews/${id}/voice-turns`, formData, {
      ...requestOptions,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  transcribeAudio: (id, audio) => {
    const formData = new FormData();
    formData.append("audio", audio, audioFileName(audio));
    return api.post(`/interviews/${id}/transcription`, formData, {
      ...transcriptionRequestOptions,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  generateSpeech: (id, text) =>
    api.post(`/interviews/${id}/speech`, { text }, { ...requestOptions, responseType: "blob" }),
  pause: (id) => api.patch(`/interviews/${id}/pause`, {}, requestOptions),
  resume: (id) => api.patch(`/interviews/${id}/resume`, {}, requestOptions),
  completeInterview: (id) => api.post(`/interviews/${id}/complete`, {}, generationRequestOptions),
  deleteInterview: (id) => api.delete(`/interviews/${id}`, requestOptions),
};

function audioFileName(audio) {
  const mimeType = audio?.type?.toLowerCase().split(";", 1)[0];
  const extensionByMimeType = {
    "audio/aac": "aac",
    "audio/mp3": "mp3",
    "audio/mpeg": "mp3",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/webm": "webm",
  };
  return `interview-answer.${extensionByMimeType[mimeType] || "wav"}`;
}

export default interviewService;
