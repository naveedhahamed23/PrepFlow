import { useState } from "react";
import { Building2, Check, ChevronDown, Copy, Download, FileText, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Card from "../ui/Card";
import Button from "../ui/Button";
import Input from "../ui/Input";
import coverLetterService from "../../services/coverLetterService";
import { useToast } from "../../context/ToastContext";

const toneOptions = [
  { value: "professional", label: "Professional" },
  { value: "enthusiastic", label: "Enthusiastic" },
  { value: "confident", label: "Confident" },
  { value: "friendly", label: "Friendly" },
];

function ToneSelector({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const selected = toneOptions.find((option) => option.value === value) || toneOptions[0];
  return (
    <div className="relative">
      <label className="mb-1.5 block text-sm font-medium text-text-muted" id="cover-tone-label">Tone</label>
      <button
        type="button"
        aria-labelledby="cover-tone-label"
        aria-expanded={open}
        onClick={() => setOpen((state) => !state)}
        className="flex min-h-11 w-full items-center justify-between rounded-lg border border-bg-border bg-bg-card px-3 text-sm text-text transition-colors hover:border-primary/50"
      >
        {selected.label}
        <ChevronDown size={16} className={`text-text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-bg-border bg-bg-card shadow-xl"
          >
            {toneOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => { onChange(option.value); setOpen(false); }}
                className={`min-h-10 w-full px-3 text-left text-sm transition-colors hover:bg-bg-hover ${option.value === value ? "text-primary" : "text-text"}`}
              >
                {option.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function CoverLetter({ resumeData }) {
  const toast = useToast();
  const [form, setForm] = useState({ role: "", company: "", tone: "professional", jobDescription: "" });
  const [generating, setGenerating] = useState(false);
  const [letter, setLetter] = useState("");
  const [copied, setCopied] = useState(false);
  const handleChange = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleGenerate = async () => {
    if (!form.role.trim() || !form.company.trim()) {
      toast.error("Enter the target role and company name.");
      return;
    }
    if (!resumeData?.personalInfo?.name && !resumeData?.summary && !resumeData?.experience?.length) {
      toast.error("Add resume details before generating a tailored letter.");
      return;
    }
    setGenerating(true);
    try {
      const { data } = await coverLetterService.generateCoverLetter({
        role: form.role.trim(),
        company: form.company.trim(),
        tone: form.tone,
        jobDescription: form.jobDescription.trim(),
        resumeData,
      });
      if (!data?.content?.trim()) throw new Error("The AI service returned an empty letter.");
      setLetter(data.content.trim());
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Cover letter generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy the letter. Check clipboard permissions.");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([letter], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cover-letter-${form.company.trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "draft"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.35fr)]">
      <div className="space-y-5">
        <Card className="p-5 sm:p-6">
          <div className="mb-6 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text">Cover letter details</h2>
              <p className="mt-1 text-sm leading-5 text-text-muted">Uses the resume you are currently editing.</p>
            </div>
          </div>
          <div className="space-y-5">
            <Input label="Target role" placeholder="e.g. Product designer" value={form.role} onChange={(e) => handleChange("role", e.target.value)} />
            <Input label="Company name" icon={Building2} placeholder="Company" value={form.company} onChange={(e) => handleChange("company", e.target.value)} />
            <ToneSelector value={form.tone} onChange={(value) => handleChange("tone", value)} />
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-muted" htmlFor="cover-job-description">Job description <span className="font-normal">(optional)</span></label>
              <textarea
                id="cover-job-description"
                rows={5}
                value={form.jobDescription}
                onChange={(e) => handleChange("jobDescription", e.target.value)}
                placeholder="Paste the role requirements to tailor the letter more closely."
                className="w-full resize-y rounded-lg border border-bg-border bg-bg-card px-3 py-2.5 text-sm leading-6 text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
              />
            </div>
            <Button className="w-full" icon={Sparkles} loading={generating} onClick={handleGenerate}>
              {letter ? "Generate again" : "Generate cover letter"}
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-text">A stronger starting point</h3>
          <ul className="space-y-2.5 text-sm leading-5 text-text-muted">
            <li>Give the role and company their exact names.</li>
            <li>Paste the job description to focus the letter.</li>
            <li>Review every claim before sending it.</li>
          </ul>
        </Card>
      </div>

      <Card className="flex min-h-[560px] min-w-0 flex-col p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-bg-border/60 pb-4">
          <div className="flex items-center gap-2">
            <FileText size={17} className="text-primary" />
            <h2 className="text-base font-semibold text-text">Generated letter</h2>
          </div>
          {letter && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" icon={copied ? Check : Copy} onClick={handleCopy}>
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button size="sm" variant="secondary" icon={Download} onClick={handleDownload}>
                Download .txt
              </Button>
            </div>
          )}
        </div>
        {generating ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center" role="status">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
            <p className="text-sm text-text-muted">Generating from your resume and job details…</p>
          </div>
        ) : letter ? (
          <div className="min-w-0 flex-1 rounded-lg border border-bg-border/70 bg-bg-card/40 p-5 sm:p-7">
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-text">{letter}</pre>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-bg-border bg-bg-hover text-text-muted">
              <FileText size={24} />
            </div>
            <h3 className="mb-2 font-semibold text-text">Your letter will appear here</h3>
            <p className="max-w-sm text-sm leading-6 text-text-muted">
              Enter the role and company, then generate a draft grounded in your current resume. AI availability depends on the configured provider.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
