import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Analytics from "./Analytics";
import analyticsService from "../services/analyticsService";

vi.mock("../services/analyticsService", () => ({
  default: {
    getAnalytics: vi.fn(),
  },
}));

vi.mock("recharts", async () => {
  const React = await import("react");
  const Chart = ({ children }) => React.createElement("div", { "data-testid": "analytics-chart" }, children);
  const Container = ({ children }) => React.createElement("div", { className: "mock-responsive-chart" }, children);
  const Primitive = ({ children }) => React.createElement(React.Fragment, null, children);
  return {
    Area: Primitive,
    AreaChart: Chart,
    Bar: Primitive,
    BarChart: Chart,
    CartesianGrid: Primitive,
    Cell: Primitive,
    Legend: Primitive,
    Pie: Primitive,
    PieChart: Chart,
    ResponsiveContainer: Container,
    Tooltip: Primitive,
    XAxis: Primitive,
    YAxis: Primitive,
  };
});

const makeAnalytics = (overrides = {}) => ({
  rangeStart: "2026-01-01",
  rangeEnd: "2026-01-30",
  dsa: {
    totalTracked: 12,
    solved: 2,
    revisionDue: 3,
    solvedByDate: [{ date: "2026-01-03", count: 2 }],
    difficulty: [{ name: "Easy", count: 2 }],
    topics: [
      { topic: "Arrays", tracked: 5, solved: 4 },
      { topic: "Graphs", tracked: 5, solved: 1 },
    ],
  },
  study: {
    totalTasks: 6,
    completedTasks: 3,
    completedTaskMinutes: 180,
    completedByDate: [{ date: "2026-01-04", count: 1 }],
    categories: [
      { name: "DSA", count: 4 },
      { name: "Theory", count: 2 },
    ],
  },
  recentActivity: [
    {
      id: "activity-1",
      type: "STUDY_TASK_COMPLETED",
      title: "Completed Practice DSA",
      createdAt: "2026-01-04T11:44:00Z",
    },
    {
      id: "activity-2",
      type: "DSA_SOLVED",
      title: "Solved Two Sum",
      createdAt: "2026-01-03T10:15:00Z",
    },
  ],
  activityTrend: [
    { date: "2026-01-01", dsaSolved: 0, studyTasksCompleted: 0 },
    { date: "2026-01-02", dsaSolved: 0, studyTasksCompleted: 0 },
    { date: "2026-01-03", dsaSolved: 1, studyTasksCompleted: 0 },
    { date: "2026-01-04", dsaSolved: 0, studyTasksCompleted: 1 },
    { date: "2026-01-05", dsaSolved: 0, studyTasksCompleted: 0 },
    { date: "2026-01-06", dsaSolved: 0, studyTasksCompleted: 0 },
    { date: "2026-01-07", dsaSolved: 0, studyTasksCompleted: 0 },
  ],
  ...overrides,
});

describe("Analytics", () => {
  beforeEach(() => {
    analyticsService.getAnalytics.mockReset();
  });

  it("renders real summary metrics, scoped rates, topic progress, and named activity", async () => {
    analyticsService.getAnalytics.mockResolvedValue(makeAnalytics());
    const { container } = render(<Analytics />);

    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(screen.getByText("2 solved of 12 tracked · 17% solve rate")).toBeInTheDocument();
    expect(screen.getByText("3 of 6 saved tasks · 50% complete")).toBeInTheDocument();
    expect(screen.getByText("180 min")).toBeInTheDocument();
    expect(screen.getByText(/Strongest:/)).toBeInTheDocument();
    expect(screen.getAllByText("Arrays")).toHaveLength(2);
    expect(screen.getByText("4 / 5 · 80%")).toBeInTheDocument();
    expect(screen.getByText("Completed Practice DSA")).toBeInTheDocument();
    expect(screen.getByText("Study Planner")).toBeInTheDocument();
    expect(screen.getByText("Solved Two Sum")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "DSA solve rate" })).toHaveAttribute("aria-valuenow", "17");
    expect(container.querySelector("time[datetime='2026-01-04T11:44:00Z']")).toBeInTheDocument();
    expect(screen.getByText("5:14 PM")).toBeInTheDocument();
  });

  it("shows meaningful empty states instead of empty chart panels", async () => {
    analyticsService.getAnalytics.mockResolvedValue(makeAnalytics({
      dsa: {
        totalTracked: 0,
        solved: 0,
        revisionDue: 0,
        solvedByDate: [],
        difficulty: [],
        topics: [],
      },
      study: {
        totalTasks: 0,
        completedTasks: 0,
        completedTaskMinutes: 0,
        completedByDate: [],
        categories: [],
      },
      recentActivity: [],
      activityTrend: makeAnalytics().activityTrend.map((point) => ({
        ...point,
        dsaSolved: 0,
        studyTasksCompleted: 0,
      })),
    }));

    render(<Analytics />);

    expect(await screen.findByText("No dated DSA solves in this time window.")).toBeInTheDocument();
    expect(screen.getByText("No solved DSA problems to group by difficulty yet.")).toBeInTheDocument();
    expect(screen.getByText("No DSA topics are tracked yet.")).toBeInTheDocument();
    expect(screen.getByText("No study completion events in this time window.")).toBeInTheDocument();
    expect(screen.getByText("No saved Study Planner tasks yet.")).toBeInTheDocument();
    expect(screen.getByText("No recorded DSA solves or study task completions in this activity window.")).toBeInTheDocument();
    expect(screen.getByText("No DSA or study activity in this time window.")).toBeInTheDocument();
  });

  it("supports switching the completion trend between daily and seven-day totals", async () => {
    analyticsService.getAnalytics.mockResolvedValue(makeAnalytics());
    render(<Analytics />);

    await screen.findByRole("heading", { name: "Daily study task completions" });
    const weekButton = screen.getByRole("button", { name: "week" });
    fireEvent.click(weekButton);

    expect(screen.getByRole("heading", { name: "Weekly study task completions" })).toBeInTheDocument();
    expect(weekButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "day" })).toHaveAttribute("aria-pressed", "false");
  });

  it("reloads the selected range and replaces stale results", async () => {
    analyticsService.getAnalytics
      .mockResolvedValueOnce(makeAnalytics())
      .mockResolvedValueOnce(makeAnalytics({
        rangeStart: "2026-01-24",
        rangeEnd: "2026-01-30",
      }));
    render(<Analytics />);

    await screen.findByText("Completed Practice DSA");
    fireEvent.change(screen.getByRole("combobox", { name: "Analytics time range" }), {
      target: { value: "7d" },
    });

    await waitFor(() => {
      expect(analyticsService.getAnalytics).toHaveBeenNthCalledWith(
        2,
        "7d",
        expect.any(AbortSignal),
      );
    });
    expect(await screen.findByText("Jan 24, 2026 – Jan 30, 2026")).toBeInTheDocument();
  });

  it("shows a clear load error and retries on request", async () => {
    analyticsService.getAnalytics
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(makeAnalytics());
    render(<Analytics />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Analytics could not be loaded. Check your connection and try again.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: "Overview" })).toBeInTheDocument();
    expect(analyticsService.getAnalytics).toHaveBeenCalledTimes(2);
  });
});
