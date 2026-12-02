import { useEffect, useRef, useState } from "react";
import { RefreshCw, Save } from "lucide-react";
import resumeService from "../services/resumeService";
import resumeAnalysisService from "../services/resumeAnalysisService";
import aiAssistantService from "../services/aiAssistantService";
import { useToast } from "../context/ToastContext";
import ResumeTabs from "../components/resume/ResumeTabs";
import { ActionCards } from "../components/resume/ActionCards";
import { ResumeAnalysis } from "../components/resume/ResumeAnalysis";
import { TemplateSelector } from "../components/resume/TemplateSelector";
import { ResumePreview } from "../components/resume/ResumePreview";
import { ResumeEditor } from "../components/resume/ResumeEditor";
import { CoverLetter } from "../components/resume/CoverLetter";
import { MyResumes } from "../components/resume/MyResumes";
import { normalizeSectionLayout } from "../components/resume/resumeSections";
import Button from "../components/ui/Button";

const emptyResumeData = {
  personalInfo: {
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    website: "",
  },
  summary: "",
  education: [],
  skills: [],
  experience: [],
  projects: [],
  certifications: [],
  achievements: [],
  unrecognizedContent: [],
  sectionLayout: normalizeSectionLayout(),
};

function normalizeResume(data = {}) {
  return {
    ...emptyResumeData,
    ...data,
    personalInfo: { ...emptyResumeData.personalInfo, ...(data.personalInfo || {}) },
    education: Array.isArray(data.education) ? data.education : [],
    skills: Array.isArray(data.skills) ? data.skills : [],
    experience: Array.isArray(data.experience) ? data.experience : [],
    projects: Array.isArray(data.projects) ? data.projects : [],
    certifications: Array.isArray(data.certifications) ? data.certifications : [],
    achievements: Array.isArray(data.achievements) ? data.achievements : [],
    unrecognizedContent: Array.isArray(data.unrecognizedContent) ? data.unrecognizedContent : [],
    sectionLayout: normalizeSectionLayout(data.sectionLayout),
  };
}

function errorMessage(error, fallback) {
  return error.response?.data?.message || error.message || fallback;
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ResumeBuilder() {
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [activeTab, setActiveTab] = useState("build");
  const [resumeData, setResumeData] = useState(emptyResumeData);
  const [resumeName, setResumeName] = useState("My Resume");
  const [hasResume, setHasResume] = useState(false);
  const [resumeId, setResumeId] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [rewritingSummary, setRewritingSummary] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [extractionWarnings, setExtractionWarnings] = useState([]);
  const [extractionReport, setExtractionReport] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const upsertResume = (resume) => {
    setResumes((current) => [resume, ...current.filter((item) => item.id !== resume.id)]);
  };

  useEffect(() => {
    let active = true;
    resumeService.getMyResumes()
      .then(({ data }) => {
        if (active) setResumes(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (active) toastRef.current.error(errorMessage(error, "Could not load your saved resumes."));
      })
      .finally(() => {
        if (active) setLoadingResumes(false);
      });
    return () => { active = false; };
  }, []);

  const handleResumeChange = (data) => {
    setResumeData(normalizeResume(data));
    setAnalysis(null);
  };

  const persistCurrent = async () => {
    const payload = { name: resumeName.trim() || "My Resume", template: selectedTemplate, data: resumeData };
    const response = resumeId
      ? await resumeService.updateResume(resumeId, payload)
      : await resumeService.saveResume(resumeData, payload.name, selectedTemplate);
    const saved = response.data;
    setResumeId(saved.id);
    setResumeName(saved.name);
    setHasResume(true);
    upsertResume(saved);
    return saved.id;
  };

  const handleUpload = async (event) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Choose a PDF file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("PDF files must be 10 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const { data } = await resumeService.uploadResume(file);
      const uploaded = data.resume;
      setResumeData(normalizeResume(uploaded.data));
      setResumeName(uploaded.name || file.name.replace(/\.pdf$/i, ""));
      setResumeId(uploaded.id);
      setHasResume(true);
      setSelectedTemplate(uploaded.template || "modern");
      setAnalysis(uploaded.analysis || null);
      setExtractionWarnings(data.warnings || []);
      setExtractionReport({
        extractedSections: data.extractedSections || [],
        sectionsToReview: data.sectionsToReview || [],
        extractedFields: data.extractedFields || [],
        fieldsToReview: data.fieldsToReview || [],
        ocrRequired: Boolean(data.ocrRequired),
      });
      setActiveTab("build");
      upsertResume(uploaded);
      if (data.extractionStatus === "incomplete") {
        toast.warning("The PDF was saved, but some details were not extracted. Review the notes and complete the editor.");
      } else {
        toast.success("PDF text extracted. Review the populated resume before saving changes.");
      }
    } catch (error) {
      toast.error(errorMessage(error, "The PDF could not be uploaded or parsed."));
    } finally {
      setUploading(false);
    }
  };

  const handleCreateNew = () => {
    setResumeData(normalizeResume());
    setResumeName("My Resume");
    setResumeId(null);
    setHasResume(true);
    setSelectedTemplate("modern");
    setAnalysis(null);
    setExtractionWarnings([]);
    setExtractionReport(null);
    setTargetRole("");
    setJobDescription("");
    setActiveTab("build");
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await persistCurrent();
      toast.success("Resume saved to your library.");
    } catch (error) {
      toast.error(errorMessage(error, "Resume could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!hasResume) return;
    setDownloading(true);
    try {
      await persistCurrent();
      const { data } = await resumeService.exportPdf(resumeData, selectedTemplate, resumeName);
      const filename = `${resumeName.trim().replace(/[^a-z0-9._-]+/gi, "-") || "resume"}.pdf`;
      saveBlob(data, filename);
      toast.success("Edited resume PDF downloaded.");
    } catch (error) {
      toast.error(errorMessage(error, "The edited resume PDF could not be generated."));
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadSaved = async (resume) => {
    try {
      const { data } = await resumeService.exportPdf(resume.data, resume.template, resume.name);
      saveBlob(data, `${resume.name.replace(/[^a-z0-9._-]+/gi, "-") || "resume"}.pdf`);
    } catch (error) {
      toast.error(errorMessage(error, "The saved resume PDF could not be generated."));
    }
  };

  const handleDownloadOriginal = async (resume) => {
    try {
      const { data } = await resumeService.downloadOriginal(resume.id);
      const filename = (resume.originalFileName || "original-resume.pdf").split(/[\\/]/).pop();
      saveBlob(data, filename);
    } catch (error) {
      toast.error(errorMessage(error, "The original uploaded PDF could not be downloaded."));
    }
  };

  const handleAnalyze = async () => {
    if (!hasResume) {
      toast.error("Create or upload a resume before analyzing it.");
      return;
    }
    setAnalyzing(true);
    try {
      const id = await persistCurrent();
      const { data } = await resumeAnalysisService.analyzeResume(id, targetRole, jobDescription);
      setAnalysis(data);
      setResumes((current) => current.map((resume) =>
        resume.id === id ? { ...resume, analysis: data, updatedAt: new Date().toISOString() } : resume
      ));
    } catch (error) {
      toast.error(errorMessage(error, "Resume analysis failed."));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === "analyze" && hasResume && !analysis && !analyzing) handleAnalyze();
  };

  const handleEditResume = (resume) => {
    setResumeData(normalizeResume(resume.data));
    setResumeName(resume.name);
    setResumeId(resume.id);
    setHasResume(true);
    setSelectedTemplate(resume.template || "modern");
    setAnalysis(resume.analysis || null);
    setExtractionWarnings([]);
    setExtractionReport(null);
    setActiveTab("build");
  };

  const handleDeleteResume = async (id) => {
    try {
      await resumeService.deleteResume(id);
      setResumes((current) => current.filter((resume) => resume.id !== id));
      if (resumeId === id) handleCreateNew();
      toast.success("Resume deleted.");
    } catch (error) {
      toast.error(errorMessage(error, "Resume could not be deleted."));
    }
  };

  const handleDuplicateResume = async (resume) => {
    try {
      const { data } = await resumeService.duplicateResume(resume.id);
      upsertResume(data);
      toast.success("A new resume version was created.");
    } catch (error) {
      toast.error(errorMessage(error, "Resume version could not be created."));
    }
  };

  const handleRenameResume = async (id, name) => {
    try {
      const { data } = await resumeService.renameResume(id, name);
      setResumes((current) => current.map((resume) => resume.id === id ? { ...resume, name: data.name, updatedAt: data.updatedAt } : resume));
      if (resumeId === id) setResumeName(data.name);
      toast.success("Resume renamed.");
    } catch (error) {
      toast.error(errorMessage(error, "Resume could not be renamed."));
      throw error;
    }
  };

  const handleRewriteSummary = async () => {
    if (!resumeData.summary.trim()) return;
    setRewritingSummary(true);
    try {
      const prompt = [
        "Rewrite the professional summary below to be concise, clear, and specific to the candidate's actual background.",
        "Do not invent accomplishments, years of experience, skills, credentials, or metrics. Return only the revised summary.",
        `Target title: ${resumeData.personalInfo.title || "Not specified"}`,
        `Skills: ${resumeData.skills.join(", ") || "Not specified"}`,
        `Current summary: ${resumeData.summary}`,
      ].join("\n");
      const { data } = await aiAssistantService.sendMessage(prompt);
      if (!data.content?.trim()) throw new Error("The AI service returned an empty summary.");
      handleResumeChange({ ...resumeData, summary: data.content.trim() });
      toast.success("Summary rewritten. Review it before using it.");
    } catch (error) {
      toast.error(errorMessage(error, "AI summary rewriting is unavailable."));
    } finally {
      setRewritingSummary(false);
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "build":
        return (
          <div className="space-y-5">
            <ActionCards onUpload={handleUpload} isUploading={uploading} onCreateNew={handleCreateNew} />
            {hasResume && (
              <>
                {(extractionReport || extractionWarnings.length > 0) && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4" role="status">
                    <h2 className="mb-2 text-sm font-semibold text-amber-300">
                      {extractionReport?.sectionsToReview?.length ? "Review PDF extraction" : "PDF extraction results"}
                    </h2>
                    {extractionReport?.ocrRequired && (
                      <p className="mb-2 text-sm text-amber-100/90">This PDF has no selectable text. OCR has not been performed; enter the details manually.</p>
                    )}
                    {extractionReport?.extractedSections?.length > 0 && (
                      <p className="mb-1 text-sm text-amber-100/90">
                        Extracted: {extractionReport.extractedSections.join(", ")}.
                      </p>
                    )}
                    {extractionReport?.extractedFields?.length > 0 && (
                      <p className="mb-1 text-sm text-amber-100/90">
                        Contact fields extracted: {extractionReport.extractedFields.join(", ")}.
                      </p>
                    )}
                    {extractionReport?.sectionsToReview?.length > 0 && (
                      <p className="mb-1 text-sm text-amber-100/90">
                        Manual review: {extractionReport.sectionsToReview.join(", ")}.
                      </p>
                    )}
                    {extractionReport?.fieldsToReview?.length > 0 && (
                      <p className="mb-2 text-sm text-amber-100/90">
                        Missing contact fields: {extractionReport.fieldsToReview.join(", ")}.
                      </p>
                    )}
                    <ul className="list-disc space-y-1 pl-5 text-sm leading-5 text-amber-100/80">
                      {extractionWarnings.map((warning) => <li key={warning}>{warning}</li>)}
                    </ul>
                    <p className="mt-2 text-xs text-amber-100/70">The uploaded PDF is preserved. Correct or add details in the editor below.</p>
                  </div>
                )}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    aria-label="Resume title"
                    maxLength={160}
                    value={resumeName}
                    onChange={(event) => setResumeName(event.target.value)}
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-bg-border bg-bg-card px-3 text-sm text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/40"
                  />
                  <Button size="sm" variant="secondary" icon={Save} loading={saving} onClick={handleSave}>
                    Save resume
                  </Button>
                </div>
                <ResumeEditor
                  data={resumeData}
                  onChange={handleResumeChange}
                  onRewriteSummary={handleRewriteSummary}
                  rewritingSummary={rewritingSummary}
                />
              </>
            )}
          </div>
        );
      case "analyze":
        return !hasResume ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <RefreshCw size={28} className="mb-4 text-primary" />
            <h2 className="mb-2 text-base font-semibold text-text">No resume to analyze</h2>
            <p className="mb-4 text-sm text-text-muted">Upload a PDF or create a resume first.</p>
            <Button onClick={() => setActiveTab("build")}>Open editor</Button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-bg-border bg-bg-card p-5 md:grid-cols-2">
              <div>
                <label htmlFor="analysis-target-role" className="mb-1.5 block text-sm font-medium text-text-muted">Target job title <span className="font-normal">(optional)</span></label>
                <input id="analysis-target-role" value={targetRole} onChange={(event) => { setTargetRole(event.target.value); setAnalysis(null); }} placeholder="e.g. Backend engineer" className="min-h-11 w-full rounded-lg border border-bg-border bg-bg-card-2 px-3 text-sm text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/40" />
              </div>
              <div>
                <label htmlFor="analysis-job-description" className="mb-1.5 block text-sm font-medium text-text-muted">Job description <span className="font-normal">(optional)</span></label>
                <textarea id="analysis-job-description" rows={3} value={jobDescription} onChange={(event) => { setJobDescription(event.target.value); setAnalysis(null); }} placeholder="Paste requirements to compare relevant and missing keywords." className="w-full resize-y rounded-lg border border-bg-border bg-bg-card-2 px-3 py-2.5 text-sm leading-5 text-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/40" />
              </div>
            </div>
            {analyzing ? (
              <div className="flex flex-col items-center justify-center gap-4 py-16" role="status">
                <div className="h-12 w-12 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
                <p className="text-sm text-text-muted">Scoring the current resume content…</p>
              </div>
            ) : analysis ? (
              <ResumeAnalysis analysis={analysis} onAnalyze={handleAnalyze} analyzing={analyzing} />
            ) : (
              <div className="flex justify-center py-8">
                <Button icon={RefreshCw} onClick={handleAnalyze}>Analyze this resume</Button>
              </div>
            )}
          </div>
        );
      case "templates":
        return (
          <div className="space-y-5">
            <TemplateSelector selectedTemplate={selectedTemplate} setSelectedTemplate={setSelectedTemplate} />
            {hasResume && <Button size="sm" icon={Save} loading={saving} onClick={handleSave}>Save selected template</Button>}
          </div>
        );
      case "cover-letter":
        return <CoverLetter resumeData={hasResume ? resumeData : null} />;
      case "my-resumes":
        return (
          <MyResumes
            resumes={resumes}
            loading={loadingResumes}
            onCreateNew={handleCreateNew}
            onEdit={handleEditResume}
            onDelete={handleDeleteResume}
            onDuplicate={handleDuplicateResume}
            onRename={handleRenameResume}
            onDownload={handleDownloadSaved}
            onDownloadOriginal={handleDownloadOriginal}
          />
        );
      default:
        return null;
    }
  };

  const showPreview = ["build", "templates"].includes(activeTab);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-7rem)] w-full max-w-[1440px] min-w-0 flex-col">
      <header className="pf-page-header mb-6 shrink-0">
        <div>
          <p className="pf-eyebrow">Career workspace / Documents</p>
          <h1 className="pf-page-title">Resume workspace</h1>
          <p className="pf-page-lead">Build and edit resumes, keep versions in your library, and review transparent content-based analysis.</p>
        </div>
      </header>

      <div className="shrink-0">
        <ResumeTabs activeTab={activeTab} setActiveTab={handleTabChange} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-hide">
        {showPreview ? (
          <div className="mx-auto w-full max-w-[1180px] pb-8">
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.9fr)]">
              <div className="w-full min-w-0">{renderTabContent()}</div>
              <div className="w-full min-w-0">
                <ResumePreview
                  data={resumeData}
                  hasResume={hasResume}
                  template={selectedTemplate}
                  onDownload={handleDownload}
                  downloading={downloading}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1100px] pb-8">{renderTabContent()}</div>
        )}
      </div>
    </div>
  );
}
