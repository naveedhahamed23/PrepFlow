import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import DashboardShowcase from "./DashboardShowcase";

export default function Hero() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const enter = (distance, delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: distance },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : delay },
  });

  return (
    <section className="relative overflow-hidden pt-40 pb-24 sm:pt-48 sm:pb-32">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
      <motion.div
        animate={reduceMotion ? undefined : { y: [0, -20, 0] }}
        transition={reduceMotion ? undefined : { duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-primary/20 blur-[100px]"
      />
      <motion.div
        animate={reduceMotion ? undefined : { y: [0, 20, 0] }}
        transition={reduceMotion ? undefined : { duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute top-10 right-1/4 h-64 w-64 rounded-full bg-secondary/15 blur-[100px]"
      />

      <div className="relative mx-auto max-w-6xl px-5 text-center sm:px-6 lg:px-8">
        <motion.div
          {...enter(12, 0)}
          className="glass mx-auto mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary"
        >
          <Sparkles size={13} />
          Eight workspaces for placement preparation
        </motion.div>

        <motion.h1
          {...enter(16, 0.1)}
          className="text-4xl font-extrabold leading-[1.1] tracking-tight text-text sm:text-6xl lg:text-7xl"
        >
          Placement prep,
          <br />
          <span className="text-gradient-blue">finally organized.</span>
        </motion.h1>

        <motion.p
          {...enter(16, 0.2)}
          className="mx-auto mt-6 max-w-2xl text-lg text-text-muted"
        >
          Keep DSA practice, aptitude topics, study plans, and account progress together instead of
          splitting your preparation across spreadsheets.
        </motion.p>

        <motion.div
          {...enter(16, 0.3)}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <motion.button
            whileHover={reduceMotion ? undefined : { scale: 1.03 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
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

        <DashboardShowcase />
      </div>
    </section>
  );
}
