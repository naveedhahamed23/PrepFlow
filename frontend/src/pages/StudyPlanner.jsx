import { useCallback, useEffect, useState } from "react";
import PlannerHeader from "../components/studyPlanner/PlannerHeader";
import TopStats from "../components/studyPlanner/TopStats";
import ViewAndDateBar from "../components/studyPlanner/ViewAndDateBar";
import TimelineSchedule from "../components/studyPlanner/TimelineSchedule";
import AddTaskModal from "../components/studyPlanner/AddTaskModal";
import FocusModeCard from "../components/studyPlanner/FocusModeCard";
import MiniCalendar from "../components/studyPlanner/MiniCalendar";
import UpcomingDeadlinesCard from "../components/studyPlanner/UpcomingDeadlinesCard";
import StudyTipCard from "../components/studyPlanner/StudyTipCard";
import WeekView from "../components/studyPlanner/WeekView";
import MonthView from "../components/studyPlanner/MonthView";
import plannerService from "../services/plannerService";

const localDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function StudyPlanner() {
  const [selectedDate, setSelectedDate] = useState(() => localDate());
  const [viewMode, setViewMode] = useState("today");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [addTaskModalOpen, setAddTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskInitialDate, setTaskInitialDate] = useState(() => localDate());

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTasks(await plannerService.getTasks());
      return true;
    } catch {
      setError("We couldn’t load your study tasks. Please try again.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const saveTask = async (taskData) => {
    setSaving(true);
    setError("");
    try {
      if (taskData.id) await plannerService.updateTask(taskData.id, taskData);
      else await plannerService.createTask(taskData);
      if (!(await loadTasks())) return false;
      setAddTaskModalOpen(false);
      setEditingTask(null);
      return true;
    } catch {
      setError("We couldn’t save this task. Please check your connection and try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleTaskComplete = async (task) => {
    setError("");
    try {
      await plannerService.updateTask(task.id, { ...task, completed: !task.completed });
      await loadTasks();
    } catch {
      setError("We couldn’t update this task. Please try again.");
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    setError("");
    try {
      await plannerService.deleteTask(taskId);
      await loadTasks();
    } catch {
      setError("We couldn’t delete this task. Please try again.");
    }
  };

  const openNewTask = (date = selectedDate) => {
    setEditingTask(null);
    setTaskInitialDate(date);
    setSelectedDate(date);
    setAddTaskModalOpen(true);
  };
  const openEditTask = (task) => {
    const date = task.date || selectedDate;
    setEditingTask(task);
    setTaskInitialDate(date);
    setSelectedDate(date);
    setAddTaskModalOpen(true);
  };
  const upcomingTasks = tasks.filter((task) => task.date && task.date > localDate() && !task.completed)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="pf-page pb-20 sm:pb-24">
      <PlannerHeader>
        <StudyTipCard />
      </PlannerHeader>
      {error && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          <span>{error}</span>
          <button onClick={loadTasks} className="font-semibold underline">Try again</button>
        </div>
      )}
      <TopStats tasks={tasks} selectedDate={selectedDate} />
      <ViewAndDateBar
        viewMode={viewMode}
        setViewMode={setViewMode}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        onOpenAddTask={openNewTask}
      />

      {loading ? (
        <div className="rounded-xl border border-[#1E2D45] bg-[#0D1424] p-10 text-center text-sm text-text-muted">Loading your study tasks…</div>
      ) : viewMode === "week" ? (
        <WeekView
          tasks={tasks}
          selectedDate={selectedDate}
          onOpenAddTask={openNewTask}
          onSelectDate={setSelectedDate}
          onToggleComplete={(id) => {
            const task = tasks.find((item) => item.id === id);
            if (task) toggleTaskComplete(task);
          }}
          onEditTask={openEditTask}
          onDeleteTask={deleteTask}
        />
      ) : viewMode === "month" ? (
        <MonthView
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          tasks={tasks}
          onEditTask={openEditTask}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 min-w-0">
          <div className="lg:col-span-5 space-y-4 min-w-0">
            <div className="rounded-xl border border-[#1E2D45] bg-[#0D1424] p-5 shadow-sm">
              <h3 className="mb-4 text-base font-bold text-white">Schedule</h3>
              <TimelineSchedule
                tasks={tasks}
                selectedDate={selectedDate}
                onToggleComplete={(id) => {
                  const task = tasks.find((item) => item.id === id);
                  if (task) toggleTaskComplete(task);
                }}
                onEditTask={openEditTask}
                onDeleteTask={deleteTask}
                onOpenAddTask={openNewTask}
              />
            </div>
          </div>
          <div className="lg:col-span-4 space-y-6 min-w-0">
            <FocusModeCard />
            <UpcomingDeadlinesCard deadlines={upcomingTasks} />
          </div>
          <div className="lg:col-span-3 space-y-6 min-w-0">
            <MiniCalendar selectedDate={selectedDate} onSelectDate={setSelectedDate} tasks={tasks} />
          </div>
        </div>
      )}

      <AddTaskModal
        open={addTaskModalOpen}
        onClose={() => { setAddTaskModalOpen(false); setEditingTask(null); }}
        onSaveTask={saveTask}
        saving={saving}
        editingTask={editingTask}
        initialDate={taskInitialDate}
      />
    </div>
  );
}
