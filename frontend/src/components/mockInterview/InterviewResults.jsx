import { AlertTriangle, ArrowLeft, CheckCircle2, TrendingUp } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import { hasCompleteInterviewEvaluation, normalizeInterviewEvaluation } from "../../utils/interviewEvaluation";

function sessionLabel(session) {
  const type = session.customType || session.type?.replaceAll("-", " ");
  const topic = session.customTopic || session.topic?.replaceAll("-", " ");
  return [type, topic].filter(Boolean).join(" · ");
}

function ScoreBar({ score }) {
  const safeScore = Math.min(100, Math.max(0, Number(score) || 0));
  return (
    <span className="block h-2 overflow-hidden rounded bg-bg-hover" aria-hidden="true">
      <span className="block h-full rounded bg-primary-light" style={{ width: `${safeScore}%` }} />
    </span>
  );
}

export default function InterviewResults({
  session,
  evaluation: evaluationValue = session?.evaluation,
  onFinish,
  onRetry,
  isRetrying = false,
  retryError = "",
}) {
  const evaluation = normalizeInterviewEvaluation(evaluationValue);
  const answerCount = (session?.transcript || []).filter((turn) => turn.role === "user").length;
  if (!hasCompleteInterviewEvaluation(evaluation, answerCount)) {
    return (
      <div className="pf-page">
        <Card hover={false} className="mx-auto max-w-2xl p-6" role="alert">
          <h1 className="pf-panel-title">Interview evaluation is incomplete</h1>
          <p className="pf-panel-copy">
            A complete score and evidence-based feedback were not saved for this session. Your transcript is still available.
            Retry the evaluation to generate the missing feedback.
          </p>
          {retryError && <p className="mt-4 text-sm leading-6 text-danger" role="alert">{retryError}</p>}
          {onRetry && (
            <Button className="mt-5" onClick={onRetry} loading={isRetrying} disabled={isRetrying}>
              Retry evaluation
            </Button>
          )}
          <Button className="mt-5" onClick={onFinish} icon={ArrowLeft}>Return to interview practice</Button>
        </Card>
      </div>
    );
  }

  const { categories, strengths, improvements, questionFeedback } = evaluation;

  return (
    <div className="pf-page space-y-5">
      <header className="pf-page-header flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="pf-eyebrow">Interview practice / Results</p>
          <h1 className="pf-page-title">Session feedback</h1>
          <p className="pf-page-lead capitalize">{sessionLabel(session)}</p>
        </div>
        <Button variant="secondary" onClick={onFinish} icon={ArrowLeft}>Return to practice</Button>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(240px,0.65fr)_minmax(0,1.35fr)]">
        <div className="space-y-5">
          <Card hover={false} className="p-6 sm:p-8">
            <p className="text-sm font-medium text-text-muted">Overall practice score</p>
            <p className="mt-3 text-5xl font-semibold tracking-tight text-text">
              {evaluation.overallScore}<span className="text-xl font-normal text-text-muted"> / 100</span>
            </p>
            <p className="mt-4 text-sm leading-6 text-text-muted">
              {evaluation.summary || "A session-level assessment of the answers in your transcript."}
            </p>
          </Card>

          <Card hover={false} className="p-5 sm:p-6">
            <h2 className="pf-panel-title flex items-center gap-2">
              <TrendingUp size={18} className="text-primary-light" aria-hidden="true" />
              Evaluation categories
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">Each score is based on evidence from this interview.</p>
            <ul className="mt-5 space-y-5">
              {categories.map((category) => (
                <li key={category.name}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-text">{category.name}</span>
                    <span className="tabular-nums text-text">{category.score}/100</span>
                  </div>
                  <ScoreBar score={category.score} />
                  {category.evidence && <p className="mt-2 text-sm leading-6 text-text-muted">{category.evidence}</p>}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-5">
          <Card hover={false} className="p-5 sm:p-6">
            <h2 className="pf-panel-title">What went well</h2>
            {strengths.length ? (
              <ul className="mt-4 space-y-3">
                {strengths.map((strength) => (
                  <li key={strength} className="flex gap-3 text-sm leading-6 text-text">
                    <CheckCircle2 size={17} className="mt-1 shrink-0 text-success" aria-hidden="true" />
                    <span>{strength}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm leading-6 text-text-muted">No strengths were returned for this session.</p>}
          </Card>

          <Card hover={false} className="p-5 sm:p-6">
            <h2 className="pf-panel-title">Next areas to practise</h2>
            {improvements.length ? (
              <ul className="mt-4 space-y-3">
                {improvements.map((improvement) => (
                  <li key={improvement} className="flex gap-3 text-sm leading-6 text-text">
                    <AlertTriangle size={17} className="mt-1 shrink-0 text-warning" aria-hidden="true" />
                    <span>{improvement}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm leading-6 text-text-muted">No improvement areas were returned for this session.</p>}
            {evaluation.focusAreas?.length > 0 && (
              <p className="mt-4 border-t border-bg-border pt-4 text-sm leading-6 text-text-muted">
                Focus next: {evaluation.focusAreas.join(", ")}.
              </p>
            )}
          </Card>

          {questionFeedback.length > 0 && (
            <Card hover={false} className="p-5 sm:p-6">
              <h2 className="pf-panel-title">Answer-by-answer feedback</h2>
              <ol className="mt-4 space-y-5">
                {questionFeedback.map((item, index) => (
                  <li key={`${item.question}-${index}`} className="border-t border-bg-border pt-4 first:border-0 first:pt-0">
                    <h3 className="text-sm font-semibold leading-6 text-text">{item.question}</h3>
                    {item.answer && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-muted">{item.answer}</p>}
                    <p className="mt-3 text-sm leading-6 text-text">{item.whatWorked}</p>
                    {item.improvement && <p className="mt-2 text-sm leading-6 text-text-muted">{item.improvement}</p>}
                    {item.suggestedResponse && (
                      <div className="mt-3 border-l-2 border-primary-light pl-3">
                        <p className="text-xs font-medium text-text-muted">One possible answer structure</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-text">{item.suggestedResponse}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
      </div>

      <p className="text-xs leading-5 text-text-muted">
        This feedback reflects one practice transcript. It is not a guaranteed hiring outcome or a real employer’s assessment.
      </p>
    </div>
  );
}
