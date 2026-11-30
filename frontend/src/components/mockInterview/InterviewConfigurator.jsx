import { useState } from "react";
import { ArrowRight, Clock3, Code2, Globe, Mic, Users, Video } from "lucide-react";
import Card from "../ui/Card";
import Button from "../ui/Button";
import {
  interviewTypes,
  topicsByType,
  difficulties,
  durations,
  interviewModes,
  languages,
  quickPresets,
} from "../../data/interviewData";

function SelectField({ icon: Icon, label, value, options, onChange }) {
  return (
    <label className="flex min-w-0 items-start gap-3 border-b border-bg-border py-4">
      <Icon size={17} className="mt-1 shrink-0 text-primary-light" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-text">{label}</span>
        <select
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

function optionLabel(options, value) {
  return options.find((option) => String(option.value) === String(value))?.label || "Not selected";
}

export default function InterviewConfigurator({ onStartInterview }) {
  const [type, setType] = useState(interviewTypes[0].value);
  const [topic, setTopic] = useState(topicsByType.technical[0].value);
  const [difficulty, setDifficulty] = useState(difficulties[1].value);
  const [duration, setDuration] = useState(durations[1].value);
  const [mode, setMode] = useState(interviewModes[0].value);
  const [language, setLanguage] = useState(languages[0].value);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setTopic(topicsByType[nextType][0].value);
  };

  const applyPreset = (preset) => {
    setType(preset.config.type);
    setTopic(preset.config.topic);
    setDifficulty(preset.config.difficulty);
    setDuration(preset.config.duration);
    setMode(preset.config.mode);
    setLanguage(preset.config.language);
  };

  const handleStart = () => onStartInterview({ type, topic, difficulty, duration, mode, language });
  const selectedTopicOptions = topicsByType[type];

  return (
    <div className="pf-page">
      <header className="pf-page-header">
        <div>
          <p className="pf-eyebrow">Career workspace / Practice</p>
          <h1 className="pf-page-title">Interview practice</h1>
          <p className="pf-page-lead">Choose a question set and work through it at your own pace.</p>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <Card className="p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-4 border-b border-bg-border pb-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="pf-panel-title">Session settings</h2>
              <p className="pf-panel-copy">Select the material and format you want to practice.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs text-text-muted">Presets</span>
              {quickPresets.map((preset) => (
                <button key={preset.id} type="button" onClick={() => applyPreset(preset)} className="pf-control min-h-9 px-2.5 text-xs">
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-x-8 sm:grid-cols-2">
            <SelectField icon={Users} label="Interview type" value={type} options={interviewTypes} onChange={handleTypeChange} />
            <SelectField icon={Code2} label="Topic or domain" value={topic} options={selectedTopicOptions} onChange={setTopic} />
            <SelectField
              icon={Clock3}
              label="Duration"
              value={duration}
              options={durations.map((item) => ({ ...item, value: String(item.value) }))}
              onChange={setDuration}
            />
            <SelectField icon={Video} label="Difficulty" value={difficulty} options={difficulties} onChange={setDifficulty} />
            <SelectField icon={Mic} label="Interview mode" value={mode} options={interviewModes} onChange={setMode} />
            <SelectField icon={Globe} label="Language" value={language} options={languages} onChange={setLanguage} />
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-bg-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-lg text-xs leading-5 text-text-muted">
              Questions come from a local question bank. Your draft answers stay in this session; they are not saved or evaluated.
            </p>
            <Button onClick={handleStart} icon={ArrowRight} iconPosition="right">Start question practice</Button>
          </div>
        </Card>

        <aside className="pf-panel pf-panel--feature self-start">
          <p className="pf-eyebrow">Session summary</p>
          <h2 className="pf-panel-title">Your practice setup</h2>
          <dl className="mt-5 divide-y divide-bg-border">
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-text-muted">Format</dt>
              <dd className="text-right font-medium text-text">{optionLabel(interviewTypes, type)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-text-muted">Topic</dt>
              <dd className="text-right font-medium text-text">{optionLabel(selectedTopicOptions, topic)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-text-muted">Difficulty</dt>
              <dd className="text-right font-medium text-text">{optionLabel(difficulties, difficulty)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-text-muted">Duration</dt>
              <dd className="text-right font-medium text-text">{optionLabel(durations, duration)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-3 text-sm">
              <dt className="text-text-muted">Mode</dt>
              <dd className="text-right font-medium text-text">{optionLabel(interviewModes, mode)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
