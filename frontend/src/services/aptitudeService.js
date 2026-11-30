import api from "./api";

const aptitudeService = {
  getTopics: () => api.get("/aptitude/topics"),
  getAnalytics: () => api.get("/aptitude/analytics"),
  getSummary: () => api.get("/aptitude/summary"),
};

export default aptitudeService;
