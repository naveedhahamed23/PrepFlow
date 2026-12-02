import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Leaderboard from "./Leaderboard";
import leaderboardService from "../services/leaderboardService";

vi.mock("../services/leaderboardService", () => ({
  default: {
    getLeaderboard: vi.fn(),
    searchUsers: vi.fn(),
    followUser: vi.fn(),
    unfollowUser: vi.fn(),
  },
}));

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { id: "current-user" } }),
}));

const learner = (overrides = {}) => ({
  userId: "learner-1",
  username: "learner",
  displayName: "Learner One",
  college: "Example College",
  rank: 1,
  xp: 20,
  lifetimeXp: 20,
  level: 1,
  xpIntoLevel: 20,
  xpPerLevel: 1000,
  dsaSolved: 2,
  tasksCompleted: 3,
  studyMinutes: 90,
  currentUser: false,
  following: false,
  ...overrides,
});

const makeLeaderboard = (overrides = {}) => {
  const first = learner();
  const currentUser = learner({
    userId: "current-user",
    username: "naveedhahamed",
    displayName: "Naveedh Ahamed",
    rank: 2,
    xp: 18,
    lifetimeXp: 26,
    xpIntoLevel: 26,
    dsaSolved: 1,
    tasksCompleted: 7,
    studyMinutes: 240,
    currentUser: true,
  });
  return {
    topThree: [first],
    entries: [first, currentUser],
    totalUsers: 2,
    page: 1,
    pageSize: 10,
    totalPages: 1,
    currentUserRank: 2,
    currentUser,
    scope: "global",
    period: "all-time",
    collegeScope: null,
    weeklyProgress: [
      { date: "2026-05-04", xp: 10 },
      { date: "2026-05-05", xp: 0 },
      { date: "2026-05-06", xp: 2 },
      { date: "2026-05-07", xp: 0 },
      { date: "2026-05-08", xp: 0 },
      { date: "2026-05-09", xp: 0 },
      { date: "2026-05-10", xp: 0 },
    ],
    scoreFormula: "10 XP per DSA solve and 2 XP per study task, awarded once per record.",
    ...overrides,
  };
};

describe("Leaderboard", () => {
  beforeEach(() => {
    leaderboardService.getLeaderboard.mockReset().mockResolvedValue(makeLeaderboard());
    leaderboardService.searchUsers.mockReset();
    leaderboardService.followUser.mockReset().mockResolvedValue(undefined);
    leaderboardService.unfollowUser.mockReset().mockResolvedValue(undefined);
  });

  it("shows a sparse podium, highlights the authenticated learner, and renders zero-activity days", async () => {
    render(<Leaderboard />);

    expect(await screen.findAllByText("@naveedhahamed")).toHaveLength(2);
    expect(screen.getByText("26 lifetime XP")).toBeInTheDocument();
    expect(screen.getByText("Tasks done").parentElement).toHaveTextContent("7");
    expect(screen.getByText("12 XP total")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Tue, May 5: 0 XP" })).toBeInTheDocument();
    expect(screen.queryByText("@third-place")).not.toBeInTheDocument();
    expect(screen.getAllByText("You").length).toBeGreaterThan(0);
  });

  it("keeps the podium and rankings in the main column and orders the sidebar cards", async () => {
    const { container } = render(<Leaderboard />);

    await screen.findByRole("heading", { name: "Rankings" });

    const main = container.querySelector("main");
    const sidebar = container.querySelector("aside");
    expect([...main.querySelectorAll("h2")].map((heading) => heading.textContent)).toEqual([
      "Global leaderboard",
      "Rankings",
    ]);
    expect([...sidebar.querySelectorAll("h2")].map((heading) => heading.textContent)).toEqual([
      "Weekly XP",
      "Find Friends",
    ]);
    expect(sidebar).toHaveTextContent("Your Rank");
  });

  it("reveals XP guidance from the heading and closes it with Escape or an outside click", async () => {
    render(<Leaderboard />);

    const trigger = await screen.findByRole("button", { name: "How XP Works" });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(await screen.findByRole("dialog", { name: "How XP Works" })).toHaveTextContent(
      "10 XP per DSA solve and 2 XP per study task",
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "How XP Works" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "How XP Works" })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog", { name: "How XP Works" })).not.toBeInTheDocument();
  });

  it("loads the selected time period without changing the existing scope", async () => {
    render(<Leaderboard />);

    await screen.findAllByText("@naveedhahamed");
    fireEvent.click(screen.getByRole("button", { name: "Weekly" }));

    await waitFor(() => {
      expect(leaderboardService.getLeaderboard).toHaveBeenLastCalledWith("global", "weekly", 1, 10);
    });
  });

  it("updates follow status and prevents duplicate follow requests", async () => {
    leaderboardService.searchUsers.mockResolvedValue([{
      id: "friend-1",
      username: "friend",
      name: "Friend Learner",
      college: null,
      following: false,
    }]);
    render(<Leaderboard />);

    await screen.findByRole("heading", { name: "Find Friends" });
    fireEvent.change(screen.getByRole("textbox", { name: "Search by username" }), {
      target: { value: "friend" },
    });
    const followButton = await screen.findByRole("button", { name: "Follow @friend" });
    fireEvent.click(followButton);
    fireEvent.click(followButton);

    await waitFor(() => expect(leaderboardService.followUser).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("button", { name: "Unfollow @friend" })).toHaveTextContent("Following");
  });

  it("shows the backend follow error instead of hiding a failed action", async () => {
    leaderboardService.searchUsers.mockResolvedValue([{
      id: "friend-1",
      username: "friend",
      name: "Friend Learner",
      college: null,
      following: false,
    }]);
    leaderboardService.followUser.mockRejectedValue({
      response: { data: { message: "Follow limit reached." } },
    });
    render(<Leaderboard />);

    await screen.findByRole("heading", { name: "Find Friends" });
    fireEvent.change(screen.getByRole("textbox", { name: "Search by username" }), {
      target: { value: "friend" },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Follow @friend" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Follow limit reached.");
  });
});
