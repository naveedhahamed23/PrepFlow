import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import WeekView from "./WeekView";

describe("WeekView", () => {
  it("keeps seven days visible and routes per-day task actions to existing handlers", () => {
    const onOpenAddTask = vi.fn();
    const onSelectDate = vi.fn();
    const onToggleComplete = vi.fn();
    const task = {
      id: 42,
      date: "2026-12-03",
      title: "Review graph traversal algorithms with an intentionally long title",
      category: "DSA",
      priority: "High",
      duration: "45m",
      completed: false,
    };

    render(
      <WeekView
        tasks={[task]}
        selectedDate="2026-12-02"
        onOpenAddTask={onOpenAddTask}
        onSelectDate={onSelectDate}
        onToggleComplete={onToggleComplete}
        onEditTask={vi.fn()}
        onDeleteTask={vi.fn()}
      />
    );

    expect(screen.getByRole("region", { name: "Week schedule" })).toBeInTheDocument();
    expect(screen.getAllByRole("region")).toHaveLength(8);
    expect(screen.getByText(task.title)).toBeInTheDocument();
    expect(screen.getByText("DSA")).toBeInTheDocument();
    expect(screen.getByText("45m")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: `Add a task on ${task.date}` }));
    expect(onOpenAddTask).toHaveBeenCalledWith(task.date);

    fireEvent.click(screen.getByRole("button", { name: `Mark complete: ${task.title}` }));
    expect(onToggleComplete).toHaveBeenCalledWith(task.id);
  });
});
