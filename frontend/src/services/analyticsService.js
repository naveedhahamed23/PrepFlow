import api from "./api";

const analyticsService = {
  async getAnalytics(range = "30d") {
    const { data } = await api.get("/analytics", { params: { range } });
    return data;
  },
};

export default analyticsService;
