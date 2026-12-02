import { ArrowRight, FileText, Upload } from "lucide-react";

export function ActionCards({ onUpload, isUploading, onCreateNew }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <section className="rounded-xl border border-bg-border bg-bg-card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <Upload size={19} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text">Upload a resume PDF</h2>
            <p className="mt-1 text-sm leading-5 text-text-muted">
              Extract the text and continue editing. PDF, up to 10 MB.
            </p>
          </div>
        </div>
        <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90">
          <Upload size={16} />
          {isUploading ? "Reading PDF…" : "Choose PDF"}
          <input
            type="file"
            accept=".pdf,application/pdf"
            className="sr-only"
            onChange={onUpload}
            disabled={isUploading}
          />
        </label>
      </section>

      <section className="rounded-xl border border-bg-border bg-bg-card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-bg-border bg-bg-hover text-text">
            <FileText size={19} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-text">Start with a blank resume</h2>
            <p className="mt-1 text-sm leading-5 text-text-muted">
              Add your details section by section and preview as you go.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-bg-border px-4 py-2 text-sm font-medium text-text transition-colors hover:border-primary/50 hover:bg-bg-hover"
        >
          Start building
          <ArrowRight size={16} />
        </button>
      </section>
    </div>
  );
}
