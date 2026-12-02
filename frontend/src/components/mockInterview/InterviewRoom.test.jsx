import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import InterviewRoom from "./InterviewRoom";

const mocks = vi.hoisted(() => ({
  startRecording: vi.fn(),
  transcribeAudio: vi.fn(),
  submitAnswer: vi.fn(),
  generateSpeech: vi.fn(),
}));

vi.mock("../../services/voiceService", () => ({
  default: { startRecording: mocks.startRecording },
}));
vi.mock("../../services/aiInterviewService", () => ({
  default: {
    transcribeAudio: mocks.transcribeAudio,
    submitAnswer: mocks.submitAnswer,
  },
}));
vi.mock("../../services/interviewService", () => ({
  default: {
    generateSpeech: mocks.generateSpeech,
  },
}));
vi.mock("./AIInterviewer", () => ({ default: () => <div>Interviewer</div> }));
vi.mock("./ConversationTranscript", () => ({ default: () => <div>Conversation</div> }));
vi.mock("./InterviewTimer", () => ({ default: () => <div>Timer</div> }));
vi.mock("./EndInterviewModal", () => ({ default: () => null }));

const session = {
  id: "session-1",
  type: "technical",
  topic: "api reliability",
  difficulty: "adaptive",
  durationMinutes: 30,
  mode: "voice",
  language: "en-US",
  status: "active",
  elapsedSeconds: 30,
  transcript: [],
};

describe("InterviewRoom voice flow", () => {
  let onRecordingComplete;

  beforeEach(() => {
    onRecordingComplete = null;
    mocks.startRecording.mockImplementation((complete) => {
      onRecordingComplete = complete;
      return { stop: vi.fn(), dispose: vi.fn(), setMuted: vi.fn() };
    });
    mocks.transcribeAudio.mockReset();
    mocks.submitAnswer.mockResolvedValue({ data: { ...session, transcript: [...session.transcript] } });
    mocks.generateSpeech.mockRejectedValue(new Error("speech unavailable"));
  });

  it("records, displays live states, lets the user edit the transcript, then submits text", async () => {
    let resolveTranscription;
    mocks.transcribeAudio.mockReturnValue(new Promise((resolve) => { resolveTranscription = resolve; }));
    render(<InterviewRoom session={session} onSessionUpdate={vi.fn()} onExit={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Start recording" }));
    expect(await screen.findByText("Recording your answer…")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Finish answer" }));
    expect(screen.getByText("Transcribing your recording…")).toBeInTheDocument();
    act(() => onRecordingComplete(new Blob(["wav audio"], { type: "audio/wav" })));
    await waitFor(() => expect(mocks.transcribeAudio).toHaveBeenCalledWith(
      "session-1",
      expect.objectContaining({ type: "audio/wav" }),
    ));

    await act(async () => {
      resolveTranscription({ data: { transcript: "I inspect traces." } });
    });
    const transcript = screen.getByLabelText("Review and edit your transcript");
    expect(transcript).toHaveValue("I inspect traces.");
    fireEvent.change(transcript, { target: { value: "I inspect traces and query plans." } });
    fireEvent.click(screen.getByRole("button", { name: "Submit answer" }));

    await waitFor(() => expect(mocks.submitAnswer).toHaveBeenCalledWith(
      "session-1",
      "I inspect traces and query plans.",
      expect.any(String),
    ));
  });

  it("shows a clear microphone permission error and keeps text fallback available", async () => {
    mocks.startRecording.mockRejectedValue(
      new Error("Microphone permission was denied. Allow microphone access in your browser, or switch to text answers."),
    );
    render(<InterviewRoom session={session} onSessionUpdate={vi.fn()} onExit={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Start recording" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Microphone permission was denied");
    expect(screen.getByLabelText("Your answer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Return to voice controls" })).toBeInTheDocument();
  });

  it("shows transcription errors and offers retry without submitting an answer", async () => {
    mocks.transcribeAudio.mockRejectedValue({
      response: { data: { message: "Gemini transcription services returned HTTP 503." } },
    });
    render(<InterviewRoom session={session} onSessionUpdate={vi.fn()} onExit={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Start recording" }));
    await screen.findByText("Recording your answer…");
    fireEvent.click(screen.getByRole("button", { name: "Finish answer" }));
    act(() => onRecordingComplete(new Blob(["wav audio"], { type: "audio/wav" })));

    expect(await screen.findByRole("alert")).toHaveTextContent("Gemini transcription services returned HTTP 503.");
    expect(screen.getByRole("button", { name: "Retry transcription" })).toBeInTheDocument();
    expect(mocks.submitAnswer).not.toHaveBeenCalled();
  });
});
