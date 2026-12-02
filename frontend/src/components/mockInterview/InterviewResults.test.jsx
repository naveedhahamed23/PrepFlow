import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import InterviewResults from "./InterviewResults";

const session = {
  type: "technical",
  topic: "api reliability",
  transcript: [
    { role: "assistant", text: "How do you diagnose slow API responses?" },
    { role: "user", text: "I inspect traces and query plans." },
  ],
};

const evaluation = {
  overallScore: 75,
  summary: "You named useful diagnostic tools and can strengthen the answer with outcomes.",
  categories: [
    { name: "Relevance", score: 78, evidence: "You addressed API latency diagnosis." },
    { name: "Technical accuracy", score: 76, evidence: "You named traces and query plans." },
    { name: "Communication", score: 71, evidence: "The answer was concise but lacked a measured result." },
  ],
  strengths: ["You selected concrete diagnostic tools."],
  improvements: ["Add the measured impact of the investigation."],
  focusAreas: ["Measured outcomes"],
  questionFeedback: [
    {
      question: "How do you diagnose slow API responses?",
      answer: "I inspect traces and query plans.",
      score: 75,
      whatWorked: "You named two relevant diagnostic tools.",
      improvement: "Explain what the tools showed and what changed.",
      suggestedResponse: "Describe the signal, investigation, and measured outcome.",
    },
  ],
};

describe("InterviewResults", () => {
  it("renders the saved score and transcript-grounded feedback", () => {
    render(<InterviewResults session={{ ...session, evaluation }} onFinish={vi.fn()} />);

    expect(screen.getByText("75")).toBeInTheDocument();
    expect(screen.getByText("Relevance")).toBeInTheDocument();
    expect(screen.getByText("You selected concrete diagnostic tools.")).toBeInTheDocument();
    expect(screen.getByText("Add the measured impact of the investigation.")).toBeInTheDocument();
    expect(screen.getByText("Answer-by-answer feedback")).toBeInTheDocument();
    expect(screen.getByText("I inspect traces and query plans.")).toBeInTheDocument();
  });

  it("shows a clear failure state rather than a blank score when evaluation data is empty", () => {
    render(
      <InterviewResults
        session={{ ...session, evaluation: { overallScore: 75, categories: [], strengths: [], improvements: [] } }}
        onFinish={vi.fn()}
        onRetry={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Interview evaluation is incomplete");
    expect(screen.getByRole("button", { name: "Retry evaluation" })).toBeInTheDocument();
    expect(screen.queryByText("/ 100")).not.toBeInTheDocument();
    expect(screen.queryByText("No strengths were returned for this session.")).not.toBeInTheDocument();
  });

  it("allows retrying evaluation for an incomplete saved session", () => {
    const onRetry = vi.fn();
    render(<InterviewResults session={{ ...session, evaluation: null }} onFinish={vi.fn()} onRetry={onRetry} />);

    fireEvent.click(screen.getByRole("button", { name: "Retry evaluation" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
