import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import FocusModeCard from "./FocusModeCard";

const STORAGE_KEY = "prepflow.study-planner.focus-session.v1";

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
});

describe("FocusModeCard", () => {
  it("pauses and resumes a session, and records an early end as interrupted", () => {
    const onFocusSessionComplete = vi.fn();
    render(<FocusModeCard onFocusSessionComplete={onFocusSessionComplete} />);

    fireEvent.click(screen.getByRole("button", { name: "Start focus session" }));
    expect(screen.getByRole("timer")).toHaveTextContent("25:00");

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByText("Your progress is saved. Resume whenever you’re ready.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    fireEvent.click(screen.getByRole("button", { name: "End session" }));

    expect(screen.getByText("Session ended early")).toBeInTheDocument();
    expect(onFocusSessionComplete).not.toHaveBeenCalled();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)).status).toBe("interrupted");
  });

  it("restores a running session after a refresh", () => {
    const now = Date.now();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      id: "restored-session",
      duration: 25,
      remainingSeconds: 100,
      status: "running",
      endsAt: now + 100_000,
      completionNotified: false,
    }));

    render(<FocusModeCard />);

    expect(screen.getByRole("timer")).toHaveTextContent("01:40");
    expect(screen.getByText("Focusing now")).toBeInTheDocument();
  });

  it("marks an expired restored session complete and notifies only once", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T10:00:00"));
    const onFocusSessionComplete = vi.fn();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      id: "expired-session",
      duration: 25,
      remainingSeconds: 1,
      status: "running",
      endsAt: Date.now() - 1,
      completionNotified: false,
    }));

    const { rerender } = render(<FocusModeCard onFocusSessionComplete={onFocusSessionComplete} />);

    expect(screen.getByText("You completed your 25-minute focus session.")).toBeInTheDocument();
    expect(onFocusSessionComplete).toHaveBeenCalledTimes(1);
    rerender(<FocusModeCard onFocusSessionComplete={onFocusSessionComplete} />);
    expect(onFocusSessionComplete).toHaveBeenCalledTimes(1);
  });
});
