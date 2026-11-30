import api from "./api";

const leaderboardService = {
  async getLeaderboard(scope = "global", period = "all-time", page = 1, pageSize = 10) {
    const { data } = await api.get("/leaderboard", { params: { scope, period, sort: "xp", page, pageSize } });
    return data;
  },

  async checkUsername(username) {
    const { data } = await api.get("/auth/username-available", { params: { username } });
    return data;
  },

  async searchUsers(query) {
    const { data } = await api.get("/users/search", { params: { query } });
    return data;
  },

  async followUser(userId) {
    await api.post(`/users/${encodeURIComponent(userId)}/follow`);
  },

  async unfollowUser(userId) {
    await api.delete(`/users/${encodeURIComponent(userId)}/follow`);
  },

  async getFollowStatus(userId) {
    const { data } = await api.get(`/users/${encodeURIComponent(userId)}/follow-status`);
    return data;
  },

  notifyActivityChanged() {
    window.dispatchEvent(new Event("prepflow:leaderboard-refresh"));
  },
};

export default leaderboardService;
