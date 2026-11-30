import { motion } from "framer-motion";
import { CalendarCheck2, Clock, ListChecks, AlertCircle } from "lucide-react";

export default function TopStats({ tasks = [], selectedDate }) {
  const todaysTasks = tasks.filter((task) => task.date === selectedDate);
  const completed = todaysTasks.filter((task) => task.completed).length;
  const plannedMinutes = todaysTasks.reduce((sum, task) => {
    const hours = Number.parseInt(task.duration.match(/(\d+)h/)?.[1] || "0", 10);
    const minutes = Number.parseInt(task.duration.match(/(\d+)m/)?.[1] || "0", 10);
    return sum + (hours * 60) + minutes;
  }, 0);
  const pendingTasks = tasks.filter((task) => !task.completed).length;
  const highPriority = tasks.filter((task) => !task.completed && task.priority === "High").length;
  const cards = [
    { label: "Tasks completed", value: `${completed} / ${todaysTasks.length}`, icon: CalendarCheck2, accent: "blue" },
    { label: "Planned study time", value: `${Math.floor(plannedMinutes / 60)}h ${plannedMinutes % 60}m`, icon: Clock, accent: "cyan" },
    { label: "Tasks remaining", value: pendingTasks, icon: ListChecks, accent: "orange" },
    { label: "High priority", value: highPriority, icon: AlertCircle, accent: "blue" },
  ];

  return (
    <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, accent }) => (
        <div key={label} className="relative overflow-hidden rounded-xl border border-[#1E2D45] bg-[#0D1424] p-4 shadow-sm transition-all hover:border-blue-500/40">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">{label}</p>
              <p className="mt-1 text-2xl font-bold text-white">{value}</p>
            </div>
            <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accent === "cyan" ? "bg-sky-500/10 text-sky-400" : accent === "orange" ? "bg-amber-500/10 text-amber-400" : "bg-blue-500/10 text-blue-400"}`}>
              <Icon size={20} />
            </div>
          </div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 h-1 rounded-full bg-[#162238]" />
        </div>
      ))}
    </div>
  );
}
