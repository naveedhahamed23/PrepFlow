import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { STUDY_TIPS } from "../../data/studyPlannerData";
import plannerService from "../../services/plannerService";
import StudyPlanner from "../../pages/StudyPlanner";

vi.mock("../../services/plannerService", () => ({
  default: {
    getTasks: vi.fn(),
    createTask: vi.fn(),
    updateTask: vi.fn(),
    deleteTask: vi.fn(),
  },
}));

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

describe("StudyPlanner", () => {
  let tasks;

  beforeEach(() => {
    window.localStorage.clear();
    tasks = [{
      id: 1,
      title: "Review graph algorithms",
      description: "",
      date: today(),
      duration: "45m",
      category: "DSA",
      priority: "High",
      completed: false,
    }, {
      id: 3,
      title: "Upcoming revision session",
      description: "",
      date: tomorrow(),
      duration: "30m",
      category: "Revision",
      priority: "Medium",
      completed: false,
    }];
    plannerService.getTasks.mockImplementation(async () => tasks.map((task) => ({ ...task })));
    plannerService.createTask.mockImplementation(async (task) => {
      const saved = { ...task, id: 2, completed: false };
      tasks = [...tasks, saved];
      return saved;
    });
    plannerService.updateTask.mockImplementation(async (id, updates) => {
      tasks = tasks.map((task) => task.id === id ? { ...task, ...updates } : task);
      return tasks.find((task) => task.id === id);
    });
    plannerService.deleteTask.mockImplementation(async (id) => {
      tasks = tasks.filter((task) => task.id !== id);
    });
  });

  it("shows one Study Tip in the page header and refreshes the existing tip", async () => {
    render(<StudyPlanner />);
    const tip = await screen.findByRole("region", { name: "Study tip" });

    expect(screen.getByRole("banner")).toContainElement(tip);
    expect(screen.getAllByRole("region", { name: "Study tip" })).toHaveLength(1);
    expect(screen.getByText("Upcoming revision session")).toBeInTheDocument();
    expect(screen.getByText(`“${STUDY_TIPS[0]}”`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show another study tip" }));
    expect(screen.getByText(`“${STUDY_TIPS[1]}”`)).toBeInTheDocument();
  });

  it("creates and completes tasks through the existing planner service", async () => {
    render(<StudyPlanner />);
    await screen.findByText("Review graph algorithms");

    fireEvent.click(screen.getByRole("button", { name: "Mark complete: Review graph algorithms" }));
    await waitFor(() => expect(plannerService.updateTask).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ completed: true })
    ));

    fireEvent.click(screen.getByRole("button", { name: "Add Task" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. DSA – Arrays Practice"), {
      target: { value: "Practice binary trees" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Task" }));

    await waitFor(() => expect(plannerService.createTask).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Practice binary trees", date: today() })
    ));
    expect(await screen.findByText("Practice binary trees")).toBeInTheDocument();
  });

  it("uses the chosen week day as the new task date", async () => {
    render(<StudyPlanner />);
    await screen.findByText("Review graph algorithms");
    fireEvent.click(screen.getByRole("button", { name: "Week", exact: true }));

    fireEvent.click(await screen.findByRole("button", { name: `Add a task on ${tomorrow()}` }));

    expect(screen.getByLabelText("Date")).toHaveValue(tomorrow());
  });
});
