import api from "./api";

const aptitudeService = {
  getCategories: (signal) => api.get("/aptitude/categories", { signal }),
  getCategoryTopics: (categoryId, signal) => api.get(`/aptitude/categories/${categoryId}/topics`, { signal }),
  getCatalogTopic: (topicId, signal) => api.get(`/aptitude/topics/${topicId}`, { signal }),
  getAnalytics: (signal) => api.get("/aptitude/analytics", { signal }),
  getSummary: (signal) => api.get("/aptitude/summary", { signal }),
  getPracticeOverview: (topicId, signal) => api.get(`/aptitude/topics/${topicId}/practice`, { signal }),
  startAttempt: (topicId, configuration) => api.post(`/aptitude/topics/${topicId}/attempts`, configuration),
  getAttempt: (attemptId, signal) => api.get(`/aptitude/attempts/${attemptId}`, { signal }),
  saveAnswer: (attemptId, questionId, selectedOption) => api.put(
    `/aptitude/attempts/${attemptId}/questions/${questionId}`,
    { selectedOption },
  ),
  submitAttempt: (attemptId) => api.post(`/aptitude/attempts/${attemptId}/submit`),
  getAttemptResult: (attemptId, signal) => api.get(`/aptitude/attempts/${attemptId}/result`, { signal }),
  getHistory: (signal) => api.get("/aptitude/history", { signal }),
};

export default aptitudeService;
