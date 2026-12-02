import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("./api", () => ({ default: api }));

import interviewService from "./interviewService";

describe("interviewService transcription upload", () => {
  beforeEach(() => {
    api.post.mockResolvedValue({ data: { transcript: "recognized speech" } });
  });

  it("sends a correctly named WAV recording to the transcription-only endpoint", async () => {
    const audio = new Blob(["wav data"], { type: "audio/wav" });

    await interviewService.transcribeAudio("session-1", audio);

    const [url, payload, options] = api.post.mock.calls[0];
    expect(url).toBe("/interviews/session-1/transcription");
    expect(payload).toBeInstanceOf(FormData);
    expect(payload.get("audio").type).toBe("audio/wav");
    expect(payload.get("audio").name).toBe("interview-answer.wav");
    expect(options.timeout).toBe(240000);
    expect(options.headers["Content-Type"]).toBe("multipart/form-data");
  });
});
