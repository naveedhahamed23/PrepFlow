import api from "./api";

const authService = {
  login: (credentials) => api.post("/auth/login", credentials),
  loginWithGoogle: (idToken) => api.post("/auth/google", { idToken }),

  getCurrentUser: () => api.get("/users/me"),

  register: (payload) => {
    const { name, username, email, password, college } = payload;
    return api.post("/auth/register", { name, username, email, password, college });
  },

  forgotPassword: (email) => api.post("/auth/forgot-password", { email }),
  resetPassword: (token, newPassword) => api.post("/auth/reset-password", { token, newPassword }),
  logout: () => api.post("/auth/logout"),
};

export default authService;
