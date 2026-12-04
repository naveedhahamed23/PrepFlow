import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { cn } from "../../utils/cn";

const plans = [
  {
    name: "Starter",
    price: "Free",
    period: "forever",
    desc: "For students just getting started with structured prep.",
    features: ["DSA tracker (150 problems)", "Basic aptitude sets", "Weekly planner", "Community leaderboard"],
    cta: "Start Free",
    highlighted: false,
    action: "register",
  },
  {
    name: "Pro",
    price: "₹299",
    period: "/month",
    desc: "Full access for students actively targeting placements.",
    features: [
      "Unlimited DSA + aptitude tracking",
      "AI Assistant with unlimited chats",
      "Unlimited mock interviews",
      "Resume ATS scoring",
      "Advanced analytics & heatmaps",
    ],
    cta: "Coming Soon",
    highlighted: true,
    badge: "Coming Soon",
    pricingNote: "Planned price",
    unavailable: true,
  },
  {
    name: "Campus",
    price: "Custom",
    period: "per college",
    desc: "For training & placement cells managing entire batches.",
    features: ["Batch-wide dashboards", "Custom company-wise sheets", "Dedicated support", "Placement readiness reports"],
    cta: "Coming Soon",
    highlighted: false,
    unavailable: true,
  },
];

export default function Pricing() {
  const navigate = useNavigate();
  return (
    <section id="pricing" className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Simple pricing</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-text sm:text-4xl">Start free, upgrade when ready</h2>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={cn(
                "relative rounded-2xl border p-7",
                plan.name === "Campus" && "md:col-span-2 xl:col-span-1",
                plan.highlighted
                  ? "border-primary/40 bg-gradient-to-b from-primary/10 to-transparent shadow-glow"
                  : "border-bg-border bg-bg-card"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-text">{plan.name}</h3>
                {plan.badge && (
                  <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary-light">
                    {plan.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-text-muted">{plan.desc}</p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-text">{plan.price}</span>
                <span className="text-sm text-text-muted">{plan.period}</span>
              </div>
              {plan.pricingNote && <p className="mt-1 text-xs text-text-subtle">{plan.pricingNote}</p>}
              <ul className="mt-6 space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-text-muted">
                    <Check size={16} className="mt-0.5 shrink-0 text-success" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={plan.unavailable}
                onClick={plan.action === "register" ? () => navigate("/register") : undefined}
                className={cn(
                  "mt-8 w-full rounded-xl py-3 text-sm font-semibold",
                  plan.unavailable
                    ? "cursor-not-allowed border border-primary/30 bg-primary/10 text-primary-light"
                    : plan.highlighted
                      ? "bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-glow transition-transform hover:scale-[1.02]"
                      : "border border-bg-border text-text transition-transform hover:scale-[1.02] hover:bg-bg-hover"
                )}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
