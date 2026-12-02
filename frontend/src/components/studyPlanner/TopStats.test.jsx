import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TopStats from "./TopStats";

describe("TopStats", () => {
  it("keeps selected-day progress separate from open tasks across all dates", () => {
    render(
      <TopStats
        selectedDate="2026-12-02"
        tasks={[
          { id: 1, date: "2026-12-02", completed: true, duration: "1h 30m" },
          { id: 2, date: "2026-12-02", completed: false, duration: "30m", priority: "Medium" },
          { id: 3, date: "2026-12-05", completed: false, duration: "45m", priority: "High" },
          { id: 4, date: "2026-11-30", completed: true, duration: "1h", priority: "High" },
        ]}
      />
    );

    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByText("50% complete on Dec 2")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByText("2h")).toBeInTheDocument();
    expect(screen.getByText("2", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("1", { selector: "p" })).toBeInTheDocument();
    expect(screen.getAllByText("Open tasks across all dates")).toHaveLength(2);
  });

  it("shows a zero completion percentage when the selected date has no tasks", () => {
    render(<TopStats selectedDate="2026-12-02" tasks={[]} />);

    expect(screen.getByText("0 / 0")).toBeInTheDocument();
    expect(screen.getByText("0% complete on Dec 2")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText("0m")).toBeInTheDocument();
  });
});
