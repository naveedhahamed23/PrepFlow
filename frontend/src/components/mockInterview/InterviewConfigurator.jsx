import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Clock3, Code2, Globe, Mic, Users, Video } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import interviewService from "../../services/interviewService";
import {
  difficulties,
  durations,
  interviewModes,
  interviewTypes,
  languages,
  quickPresets,
  topicsByType,
} from "../../data/interviewOptions";

function SelectField({ icon: Icon, label, value, options, onChange, id }) {
  return (
    <label htmlFor={id} className="flex min-w-0 items-start gap-3 border-b border-bg-border py-4">
      <Icon size={17} className="mt-1 shrink-0 text-primary-light" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-text">{label}</span>
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="mt-2 min-h-9 w-full cursor-pointer border-b border-bg-border bg-transparent pr-4 text-sm text-text focus:border-primary-light focus:outline-none"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} className="bg-bg-card">
              {option.label}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}

function displayType(session) {
  return session.customType || session.type.replaceAll("-", " ");
}

function displayTopic(session) {
  return session.customTopic || session.topic.replaceAll("-", " ");
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

function errorText(error, fallback) {
  return error?.response?.data?.message || fallback;
}

function HistoryPanel({ history, isLoading, error, onOpen, onDelete }) {
  return (
    <Card hover={false} className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4 border-b border-bg-border pb-4">
        <div>
          <h2 className="pf-panel-title">Interview history</h2>
          <p className="pf-panel-copy">Saved sessions and their latest feedback.</p>
        </div>
        {isLoading && <span className="text-xs text-text-muted" role="status">Loading</span>}
      </div>
      {error && <p className="mt-4 text-sm text-danger" role="alert">{error}</p>}
      {!isLoading && !error && history.length === 0 && (
        <p className="py-6 text-sm leading-6 text-text-muted">Completed interviews will appear here.</p>
      )}
      <ul className="divide-y divide-bg-border">
        {history.map((session) => (
          <li key={session.id} className="flex items-center gap-3 py-3">
            <button
              type="button"
              onClick={() => onOpen(session.id)}
              className="min-w-0 flex-1 rounded text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-light"
              aria-label={`Open ${displayType(session)} interview about ${displayTopic(session)}`}
            >
              <span className="block truncate text-sm font-medium capitalize text-text">
                {displayType(session)} · {displayTopic(session)}
              </span>
              <span className="mt-1 block text-xs text-text-muted">
                {formatDate(session.createdAt)} · {session.durationMinutes} min · {session.status}
                {Number.isInteger(session.score) ? ` · ${session.score}/100` : ""}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onDelete(session.id)}
              className="min-h-10 shrink-0 rounded px-2 text-xs text-text-muted hover:text-danger focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-light"
              aria-label={`Delete ${displayType(session)} interview`}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function PerformancePanel({ performance, isLoading, error }) {
  return (
    <Card hover={false} className="p-5 sm:p-6">
      <div className="border-b border-bg-border pb-4">
        <p className="pf-eyebrow">Your practice</p>
        <h2 className="pf-panel-title">Interview performance</h2>
      </div>
      {error && <p className="mt-4 text-sm text-danger" role="alert">{error}</p>}
      {isLoading ? (
        <p className="mt-5 text-sm text-text-muted" role="status">Loading performance data</p>
      ) : performance ? (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            <div className="border-r border-bg-border pr-2">
              <dt className="text-xs text-text-muted">Completed</dt>
              <dd className="mt-1 text-xl font-semibold text-text">{performance.totalInterviews}</dd>
            </div>
            <div className="border-r border-bg-border px-2">
              <dt className="text-xs text-text-muted">Average</dt>
              <dd className="mt-1 text-xl font-semibold text-text">
                {Number.isFinite(performance.averageScore) ? Math.round(performance.averageScore) : "—"}
              </dd>
            </div>
            <div className="pl-2">
              <dt className="text-xs text-text-muted">Best</dt>
              <dd className="mt-1 text-xl font-semibold text-text">{performance.bestScore ?? "—"}</dd>
            </div>
          </dl>
          {performance.scoreTrend?.length > 0 ? (
            <div className="mt-5 border-t border-bg-border pt-4">
              <h3 className="text-sm font-medium text-text">Recent scores</h3>
              <ul className="mt-3 space-y-3">
                {performance.scoreTrend.slice(-5).reverse().map((point) => (
                  <li key={`${point.date}-${point.type}`} className="grid grid-cols-[82px_minmax(0,1fr)_36px] items-center gap-3">
                    <span className="truncate text-xs capitalize text-text-muted">{point.type.replaceAll("-", " ")}</span>
                    <span className="h-1.5 overflow-hidden rounded bg-bg-hover" aria-hidden="true">
                      <span className="block h-full rounded bg-primary-light" style={{ width: `${point.score}%` }} />
                    </span>
                    <span className="text-right text-xs text-text">{point.score}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-5 border-t border-bg-border pt-4 text-sm leading-6 text-text-muted">
              Complete an interview to see your score history.
            </p>
          )}
          {performance.focusAreas?.length > 0 && (
            <div className="mt-4 border-t border-bg-border pt-4">
              <h3 className="text-sm font-medium text-text">Practice next</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {performance.focusAreas.map((area) => (
                  <li key={area} className="rounded border border-bg-border px-2.5 py-1 text-xs text-text-muted">{area}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : null}
    </Card>
  );
}

export default function InterviewConfigurator({ onStartInterview, onOpenInterview }) {
  const [type, setType] = useState("technical");
  const [customType, setCustomType] = useState("");
  const [topic, setTopic] = useState("dsa");
  const [customTopic, setCustomTopic] = useState("");
  const [difficulty, setDifficulty] = useState("adaptive");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [mode, setMode] = useState("voice");
  const [language, setLanguage] = useState("en-US");
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [history, setHistory] = useState([]);
  const [performance, setPerformance] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [performanceLoading, setPerformanceLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [performanceError, setPerformanceError] = useState("");

  const selectedTopicOptions = topicsByType[type] || topicsByType.custom;
  const selectedType = interviewTypes.find((option) => option.value === type);
  const selectedTopic = selectedTopicOptions.find((option) => option.value === topic);
  const startDisabled = isStarting || (mode === "voice" && !voiceConsent);

  useEffect(() => {
    let active = true;
    interviewService.getHistory()
      .then(({ data }) => { if (active) setHistory(data); })
      .catch((error) => { if (active) setHistoryError(errorText(error, "Interview history could not be loaded.")); })
      .finally(() => { if (active) setHistoryLoading(false); });
    interviewService.getPerformanceTrend()
      .then(({ data }) => { if (active) setPerformance(data); })
      .catch((error) => { if (active) setPerformanceError(errorText(error, "Performance data could not be loaded.")); })
      .finally(() => { if (active) setPerformanceLoading(false); });
    return () => { active = false; };
  }, []);

  const applyPreset = (preset) => {
    const config = preset.config;
    setType(config.type);
    setCustomType("");
    setTopic(config.topic);
    setCustomTopic("");
    setDifficulty(config.difficulty);
    setDurationMinutes(String(config.durationMinutes));
    setMode(config.mode);
    setLanguage(config.language);
    if (config.mode !== "voice") setVoiceConsent(false);
  };

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setTopic(topicsByType[nextType]?.[0]?.value || "custom");
    setCustomTopic("");
  };

  const config = useMemo(() => ({
    type,
    customType: type === "custom" ? customType.trim() : null,
    topic,
    customTopic: topic === "custom" ? customTopic.trim() : null,
    difficulty,
    durationMinutes: Number(durationMinutes),
    mode,
    language,
  }), [type, customType, topic, customTopic, difficulty, durationMinutes, mode, language]);

  const handleStart = async () => {
    setStartError("");
    setIsStarting(true);
    try {
      await onStartInterview(config);
    } catch (error) {
      setStartError(errorText(error, "The interview could not be started. Please try again."));
    } finally {
      setIsStarting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this saved interview and its feedback?")) return;
    try {
      await interviewService.deleteInterview(id);
      setHistory((items) => items.filter((item) => item.id !== id));
      const { data } = await interviewService.getPerformanceTrend();
      setPerformance(data);
    } catch (error) {
      setHistoryError(errorText(error, "This interview could not be deleted."));
    }
  };

  return (
    <div className="pf-page">
      <header className="pf-page-header">
        <div>
          <p className="pf-eyebrow">Career workspace / Practice</p>
          <h1 className="pf-page-title">AI mock interview</h1>
          <p className="pf-page-lead">Choose a role and topic. The interviewer adapts to your answers.</p>
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
        <Card hover={false} className="p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 border-b border-bg-border pb-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="pf-panel-title">Interview settings</h2>
              <p className="pf-panel-copy">Set a focus, pace, and response format.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs text-text-muted">Start with</span>
              {quickPresets.map((preset) => (
                <button key={preset.id} type="button" onClick={() => applyPreset(preset)} className="pf-control min-h-9 px-2.5 text-xs">
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-x-8 sm:grid-cols-2">
            <SelectField id="interview-type" icon={Users} label="Interview type" value={type} options={interviewTypes} onChange={handleTypeChange} />
            <SelectField id="interview-topic" icon={Code2} label="Topic" value={topic} options={selectedTopicOptions} onChange={setTopic} />
            <SelectField
              id="interview-duration"
              icon={Clock3}
              label="Duration"
              value={durationMinutes}
              options={durations.map((item) => ({ ...item, value: String(item.value) }))}
              onChange={setDurationMinutes}
            />
            <SelectField id="interview-difficulty" icon={Video} label="Difficulty" value={difficulty} options={difficulties} onChange={setDifficulty} />
            <SelectField id="interview-mode" icon={Mic} label="Response mode" value={mode} options={interviewModes} onChange={setMode} />
            <SelectField id="interview-language" icon={Globe} label="Language" value={language} options={languages} onChange={setLanguage} />
          </div>

          {type === "custom" && (
            <label htmlFor="custom-type" className="mt-5 block text-sm font-medium text-text">
              Custom interview type
              <input
                id="custom-type"
                maxLength={100}
                value={customType}
                onChange={(event) => setCustomType(event.target.value)}
                className="pf-control mt-2 min-h-11 w-full px-3 text-sm"
                placeholder="For example, product leadership"
              />
            </label>
          )}
          {topic === "custom" && (
            <label htmlFor="custom-topic" className="mt-5 block text-sm font-medium text-text">
              Custom topic
              <input
                id="custom-topic"
                maxLength={160}
                value={customTopic}
                onChange={(event) => setCustomTopic(event.target.value)}
                className="pf-control mt-2 min-h-11 w-full px-3 text-sm"
                placeholder="Enter the role, skill, or subject"
              />
            </label>
          )}

          {mode === "voice" && (
            <label className="mt-5 flex cursor-pointer items-start gap-3 border-t border-bg-border pt-4 text-sm leading-6 text-text-muted">
              <input
                type="checkbox"
                checked={voiceConsent}
                onChange={(event) => setVoiceConsent(event.target.checked)}
                className="mt-1 size-4 accent-primary-light"
              />
              <span>
                I understand that voice recordings are sent briefly to Google Gemini for transcription and then deleted by PrepFlow.
                The transcript is saved with my interview, and Google usage charges may apply.
              </span>
            </label>
          )}

          {startError && <p className="mt-4 text-sm text-danger" role="alert">{startError}</p>}
          <div className="mt-6 flex flex-col gap-3 border-t border-bg-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-lg text-xs leading-5 text-text-muted">
              Feedback is based on this session transcript and is for practice, not a hiring decision.
            </p>
            <Button onClick={handleStart} loading={isStarting} disabled={startDisabled} icon={ArrowRight} iconPosition="right">
              Start interview
            </Button>
          </div>
        </Card>

        <aside className="space-y-5">
          <Card hover={false} className="p-5 sm:p-6">
            <p className="pf-eyebrow">Session setup</p>
            <h2 className="pf-panel-title">Selected focus</h2>
            <dl className="mt-4 divide-y divide-bg-border">
              <div className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-text-muted">Type</dt>
                <dd className="text-right font-medium capitalize text-text">{type === "custom" ? customType || "Custom" : selectedType?.label}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-text-muted">Topic</dt>
                <dd className="text-right font-medium text-text">{topic === "custom" ? customTopic || "Custom topic" : selectedTopic?.label}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-text-muted">Difficulty</dt>
                <dd className="text-right font-medium capitalize text-text">{difficulty}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-text-muted">Duration</dt>
                <dd className="text-right font-medium text-text">{durationMinutes} minutes</dd>
              </div>
              <div className="flex justify-between gap-4 py-3 text-sm">
                <dt className="text-text-muted">Mode and language</dt>
                <dd className="text-right font-medium text-text">
                  {mode === "voice" ? "Voice" : "Text"} · {languages.find((item) => item.value === language)?.label}
                </dd>
              </div>
            </dl>
          </Card>
          <PerformancePanel performance={performance} isLoading={performanceLoading} error={performanceError} />
        </aside>
      </div>

      <HistoryPanel
        history={history}
        isLoading={historyLoading}
        error={historyError}
        onOpen={onOpenInterview}
        onDelete={handleDelete}
      />
    </div>
  );
}
