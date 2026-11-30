import { useState } from "react";
import { Sparkles, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { AIAssistantProvider } from "../context/AIAssistantContext";
import ChatSidebar from "../components/aiAssistant/ChatSidebar";
import ChatWorkspace from "../components/aiAssistant/ChatWorkspace";
import QuickActions from "../components/aiAssistant/QuickActions";
import SuggestedPrompts from "../components/aiAssistant/SuggestedPrompts";
import UpgradeCard from "../components/aiAssistant/UpgradeCard";

function AIAssistantInner() {
  const [leftOpen, setLeftOpen] = useState(true);

  return (
    <div className="mx-auto flex h-[calc(100vh-7rem)] min-h-[520px] w-full max-w-[1440px] min-w-0 flex-col">
      <header className="mb-5 flex shrink-0 flex-wrap items-end justify-between gap-4 border-b border-bg-border pb-5">
        <div>
          <p className="pf-eyebrow">Learning workspace / Conversation</p>
          <h1 className="pf-page-title">AI study assistant</h1>
          <p className="pf-page-lead">Ask questions about concepts, code, and interview preparation.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftOpen((open) => !open)}
            aria-label={leftOpen ? "Hide recent conversations" : "Show recent conversations"}
            aria-expanded={leftOpen}
            className="pf-control lg:hidden"
          >
            {leftOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
            <span>History</span>
          </button>
          <div className="hidden items-center gap-2 text-xs text-text-muted sm:flex">
            <Sparkles size={14} className="text-primary-light" aria-hidden="true" />
            AI responses can require verification
          </div>
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden lg:flex-row">

        <div className={`
          flex-col overflow-hidden rounded-lg border border-bg-border bg-bg-card transition-all duration-200
          ${leftOpen ? "flex max-h-40 w-full shrink-0" : "hidden"}
          lg:flex lg:max-h-none lg:w-60 lg:shrink-0
        `}>
          <ChatSidebar className="h-full" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-bg-border bg-bg-card">
          <ChatWorkspace />
        </div>

        <div className={`
          hidden w-64 shrink-0 flex-col gap-3 overflow-y-auto custom-scrollbar xl:flex xl:shrink-0
        `}>
          <QuickActions />
          <SuggestedPrompts />
          <UpgradeCard />
        </div>
      </div>
    </div>
  );
}

export default function AIAssistant() {
  return (
    <AIAssistantProvider>
      <AIAssistantInner />
    </AIAssistantProvider>
  );
}
