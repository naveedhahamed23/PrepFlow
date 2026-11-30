import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";

const faqs = [
  {
    q: "How is my progress saved?",
    a: "Sign in with a connected PrepFlow backend to save account-based activity. If the backend is unavailable, sign-in and saved progress cannot be used.",
  },
  {
    q: "Where should I start?",
    a: "Choose the workspace that matches your next task: practice problems, plan study time, or review progress.",
  },
  {
    q: "Can I track company-specific problem sets?",
    a: "Yes, every DSA problem can be tagged with the companies that have asked it, and you can filter your tracker by company.",
  },
  {
    q: "How does the revision scheduler work?",
    a: "PrepFlow uses spaced repetition principles — problems you mark as solved get automatically queued for revision at increasing intervals.",
  },
  {
    q: "Does PrepFlow offer institution-wide accounts?",
    a: "Institution-wide accounts are not available yet. PrepFlow currently focuses on individual student workspaces.",
  },
];

export default function FAQ() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="py-24 sm:py-32">
      <div className="mx-auto max-w-3xl px-5 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-semibold text-primary">Questions</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-text sm:text-4xl">Frequently asked</h2>
        </div>

        <div className="mt-12 space-y-3">
          {faqs.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-2xl border border-bg-border bg-bg-card">
              <button
                onClick={() => setOpen(open === i ? -1 : i)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <span className="text-sm font-medium text-text">{f.q}</span>
                <motion.span animate={{ rotate: open === i ? 45 : 0 }} transition={{ duration: 0.2 }}>
                  <Plus size={16} className="text-text-muted" />
                </motion.span>
              </button>
              <AnimatePresence>
                {open === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p className="px-5 pb-4 text-sm leading-relaxed text-text-muted">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
