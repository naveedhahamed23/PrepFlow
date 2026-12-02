import { Code2, Calculator, Trophy, FileText, MessagesSquare, Bot, TrendingUp, CalendarClock } from "lucide-react";

const features = [
  { icon: Code2, title: "DSA Tracker", desc: "Track problems by topic and difficulty, with progress linked to your account." },
  { icon: Calculator, title: "Aptitude", desc: "Browse aptitude topics and review progress recorded in your workspace." },
  { icon: CalendarClock, title: "Study Planner", desc: "Organize study tasks, due dates, and weekly preparation plans." },
  { icon: TrendingUp, title: "Analytics", desc: "Review trends based on DSA practice and study activity in your account." },
  { icon: Trophy, title: "Leaderboard", desc: "See learner rankings and profiles alongside your preparation progress." },
  { icon: FileText, title: "Resume Workspace", desc: "Organize resume sections and review a structured preview." },
  { icon: MessagesSquare, title: "Interview Practice", desc: "Run tailored mock interviews, review AI feedback, and pick up where you left off." },
  { icon: Bot, title: "AI Assistant", desc: "Ask study and technical questions in a focused conversation." },
];

export default function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-16">
      <div className="mx-auto w-full max-w-[1160px] px-5 sm:px-6 lg:px-9">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary-light">Everything in one place</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Eight ways to prepare. <span className="text-text-muted">One workspace.</span>
          </h2>
          <p className="mt-4 text-base leading-6 text-text-muted">
            Track practice, plan your week, and see what needs attention across your preparation.
          </p>
        </div>

        <div className="mt-8 grid min-w-0 auto-rows-fr grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
          {features.map((feature, index) => (
            <article
              key={feature.title}
              className={`min-w-0 min-h-[170px] rounded-[14px] border border-[#263247] bg-[#141B2A] p-5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-[0_12px_30px_-20px_rgba(59,130,246,0.65)] motion-reduce:transition-none lg:col-span-2 lg:min-h-[188px] lg:p-6 ${
                index === 6 ? "lg:col-start-2" : index === 7 ? "lg:col-start-4" : ""
              }`}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-primary/20 bg-primary/10 text-primary-light">
                <feature.icon size={20} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-[18px] font-semibold leading-6 tracking-tight text-text">
                {feature.title}
              </h3>
              <p className="mt-2 text-[14px] leading-5 text-[#A1AEC0]">{feature.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
