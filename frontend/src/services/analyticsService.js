import api from "./api";

const analyticsService = {
  async getAnalytics(range = "30d", signal) {
    const { data } = await api.get("/analytics", { params: { range }, signal });
    return data;
  },
};

export default analyticsService;
