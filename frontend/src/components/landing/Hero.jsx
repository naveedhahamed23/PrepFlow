import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

export default function Hero() {
  const navigate = useNavigate();

  return (
    <section className="relative overflow-hidden pt-40 pb-24 sm:pt-48 sm:pb-32">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
      <motion.div
        animate={{ y: [0, -20, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-primary/20 blur-[100px]"
      />
      <motion.div
        animate={{ y: [0, 20, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute top-10 right-1/4 h-64 w-64 rounded-full bg-secondary/15 blur-[100px]"
      />

      <div className="relative mx-auto max-w-5xl px-5 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass mx-auto mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary"
        >
          <Sparkles size={13} />
          Eight workspaces for placement preparation
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl font-extrabold leading-[1.1] tracking-tight text-text sm:text-6xl lg:text-7xl"
        >
          Placement prep,
          <br />
          <span className="text-gradient-blue">finally organized.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mt-6 max-w-2xl text-lg text-text-muted"
        >
          Keep DSA practice, aptitude topics, study plans, and account progress together instead of
          splitting your preparation across spreadsheets.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate("/register")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-glow sm:w-auto"
          >
            Start Preparing Free <ArrowRight size={16} />
          </motion.button>
          <a
            href="#features"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-bg-border px-7 py-3.5 text-sm font-semibold text-text transition-colors hover:bg-bg-card sm:w-auto"
          >
            Explore the workspaces <ArrowRight size={16} />
          </a>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="glass-strong shadow-card relative mx-auto mt-20 max-w-4xl rounded-2xl border border-bg-border p-2"
        >
          <div className="rounded-xl bg-bg-card p-5 sm:p-8">
            <div className="flex items-center justify-between border-b border-bg-border pb-4">
              <div>
                <p className="text-xs text-text-muted">PrepFlow / Workspace</p>
                <p className="mt-1 text-sm font-semibold text-text">Your preparation, in context</p>
              </div>
              <span className="rounded-md border border-bg-border px-2.5 py-1 text-xs text-text-muted">Workspaces</span>
            </div>
            <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2">
              {[
                { label: "DSA tracker", detail: "Problems, topics, and revision" },
                { label: "Study planner", detail: "Tasks and weekly plans" },
                { label: "Aptitude", detail: "Topics and saved progress" },
                { label: "Analytics", detail: "Trends from your activity" },
              ].map((workspace) => (
                <div key={workspace.label} className="flex items-center justify-between gap-4 border border-bg-border px-4 py-3 text-left">
                  <div>
                    <p className="text-sm font-medium text-text">{workspace.label}</p>
                    <p className="mt-1 text-xs text-text-muted">{workspace.detail}</p>
                  </div>
                  <ArrowRight size={15} className="shrink-0 text-primary-light" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
