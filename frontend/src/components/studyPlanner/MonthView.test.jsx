import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MonthView from "./MonthView";

describe("MonthView", () => {
  it("selects dates, opens a task for editing, and indicates overflow tasks", () => {
    const onSelectDate = vi.fn();
    const onEditTask = vi.fn();
    const tasks = [1, 2, 3, 4].map((number) => ({
      id: number,
      date: "2026-12-10",
      title: `Practice set ${number}`,
      category: number % 2 ? "DSA" : "Aptitude",
    }));

    render(
      <MonthView
        selectedDate="2026-12-12"
        onSelectDate={onSelectDate}
        onEditTask={onEditTask}
        tasks={tasks}
      />
    );

    expect(screen.getByText("+1 more")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Select December 10, 2026" }));
    expect(onSelectDate).toHaveBeenCalledWith("2026-12-10");

    fireEvent.click(screen.getByRole("button", { name: /Practice set 1/ }));
    expect(onSelectDate).toHaveBeenLastCalledWith("2026-12-10");
    expect(onEditTask).toHaveBeenCalledWith(tasks[0]);
  });

  it("navigates months while keeping the selected day where possible", () => {
    const onSelectDate = vi.fn();
    const { rerender } = render(<MonthView selectedDate="2026-12-31" onSelectDate={onSelectDate} tasks={[]} />);

    fireEvent.click(screen.getByRole("button", { name: "Next month" }));

    expect(onSelectDate).toHaveBeenCalledWith("2027-01-31");
    rerender(<MonthView selectedDate="2027-01-31" onSelectDate={onSelectDate} tasks={[]} />);
    expect(screen.getByRole("heading", { name: "January 2027" })).toBeInTheDocument();
  });
});
