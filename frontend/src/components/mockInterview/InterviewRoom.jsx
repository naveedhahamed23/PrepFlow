import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import Button from "../ui/Button";
import aiInterviewService from "../../services/aiInterviewService";

export default function InterviewRoom({ config, onExit }) {
  const [session] = useState(() => aiInterviewService.initializeSession(config));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isComplete, setIsComplete] = useState(false);
  const question = session.questions[questionIndex];

  const saveAnswer = (value) => {
    setAnswers((current) => ({ ...current, [questionIndex]: value }));
  };

  if (isComplete) {
    const answeredCount = Object.values(answers).filter((answer) => answer.trim().length > 0).length;

    return (
      <div className="fixed inset-0 z-[100] overflow-y-auto bg-bg px-4 py-8 sm:px-8">
        <main className="mx-auto max-w-3xl">
          <div className="flex items-start justify-between gap-6 border-b border-bg-border pb-6">
            <div>
              <p className="pf-eyebrow">Interview practice / Complete</p>
              <h1 className="pf-page-title">Practice complete</h1>
              <p className="pf-page-lead">
                {answeredCount} of {session.questions.length} questions have a draft answer.
              </p>
            </div>
            <Button variant="ghost" onClick={onExit} aria-label="Close practice">
              <X size={18} />
            </Button>
          </div>

          <div className="mt-6 space-y-4">
            {session.questions.map((item, index) => (
              <section key={`${index}-${item.text}`} className="pf-panel">
                <h2 className="text-sm font-semibold text-text">Question {index + 1}</h2>
                <p className="mt-2 leading-6 text-text">{item.text}</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-muted">
                  {answers[index]?.trim() || "No answer drafted."}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-bg-border pt-5 sm:flex-row sm:justify-between">
            <p className="max-w-xl text-sm leading-6 text-text-muted">
              This practice session is not saved. Feedback and scoring are not available here.
            </p>
            <Button onClick={onExit}>Return to interview practice</Button>
          </div>
        </main>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-bg px-5">
        <div className="pf-panel max-w-lg text-center">
          <h1 className="pf-panel-title">No questions available</h1>
          <p className="pf-panel-copy">This question set has no prompts for the selected options.</p>
          <Button className="mt-5" onClick={onExit}>Return to setup</Button>
        </div>
      </div>
    );
  }

  const progress = ((questionIndex + 1) / session.questions.length) * 100;

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-bg">
      <header className="border-b border-bg-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="pf-eyebrow">Question practice</p>
            <p className="truncate text-sm font-medium capitalize text-text">
              {config.type} / {config.topic} / {config.difficulty}
            </p>
          </div>
          <Button variant="ghost" onClick={onExit} aria-label="Exit question practice">
            <X size={18} />
          </Button>
        </div>
        <div className="h-1 bg-bg-hover" aria-hidden="true">
          <div className="h-full bg-primary-light transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
        <div className="flex items-center justify-between gap-4 text-sm text-text-muted">
          <span>Question {questionIndex + 1} of {session.questions.length}</span>
          <span>{config.duration} minute session target</span>
        </div>

        <section className="mt-5 border-y border-bg-border py-7 sm:py-9">
          <p className="pf-eyebrow">Prompt</p>
          <h1 className="text-2xl font-semibold leading-snug tracking-tight text-text sm:text-3xl">
            {question.text}
          </h1>
          <label htmlFor="practice-answer" className="mt-8 block text-sm font-medium text-text">
            Draft your answer
          </label>
          <textarea
            id="practice-answer"
            value={answers[questionIndex] || ""}
            onChange={(event) => saveAnswer(event.target.value)}
            placeholder="Write the points you want to cover..."
            rows={8}
            className="mt-2 w-full resize-y rounded-md border border-bg-border bg-bg-card px-4 py-3 text-sm leading-6 text-text placeholder:text-text-muted focus:border-primary-light focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <p className="mt-2 text-xs leading-5 text-text-muted">
            Drafts are held only while this page stays open. Nothing is sent to an evaluator or saved to your account.
          </p>
        </section>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="secondary"
            onClick={() => setQuestionIndex((index) => Math.max(index - 1, 0))}
            disabled={questionIndex === 0}
            icon={ArrowLeft}
          >
            Previous question
          </Button>
          <div className="flex flex-col gap-3 sm:flex-row">
            {questionIndex < session.questions.length - 1 ? (
              <Button onClick={() => setQuestionIndex((index) => index + 1)} icon={ArrowRight} iconPosition="right">
                Next question
              </Button>
            ) : (
              <Button onClick={() => setIsComplete(true)} icon={Check}>
                Review answers
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
