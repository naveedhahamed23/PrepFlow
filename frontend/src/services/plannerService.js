import api from "./api";
import leaderboardService from "./leaderboardService";

const DURATION_LABELS = new Map([
  [15, "15m"],
  [30, "30m"],
  [45, "45m"],
  [60, "1h"],
  [90, "1h 30m"],
  [120, "2h"],
  [180, "3h"],
]);

const durationMinutes = (value) => {
  if (typeof value === "number") return value;
  const match = /(?:(\d+)h)?\s*(?:(\d+)m)?/.exec(value || "");
  return (Number(match?.[1] || 0) * 60) + Number(match?.[2] || 0) || 60;
};

const fromApi = (task) => ({
  ...task,
  date: task.dueDate,
  completed: task.completed,
  duration: DURATION_LABELS.get(task.duration) || (task.duration ? `${task.duration}m` : "1h"),
});

const toApi = (task) => ({
  title: task.title,
  description: task.description || "",
  category: task.category,
  priority: task.priority,
  duration: durationMinutes(task.duration),
  completed: task.completed,
  dueDate: task.date,
});

const plannerService = {
  async getTasks() {
    const { data } = await api.get("/planner/tasks");
    return data.map(fromApi);
  },

  async createTask(task) {
    const { data } = await api.post("/planner/tasks", toApi(task));
    if (data.completed) leaderboardService.notifyActivityChanged();
    return fromApi(data);
  },

  async updateTask(id, updates) {
    const { data } = await api.put(`/planner/tasks/${id}`, toApi(updates));
    if (data.completed && updates.completed === true) leaderboardService.notifyActivityChanged();
    return fromApi(data);
  },

  async deleteTask(id) {
    await api.delete(`/planner/tasks/${id}`);
  },
};

export default plannerService;
