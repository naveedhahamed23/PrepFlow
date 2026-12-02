import { afterEach, describe, expect, it, vi } from "vitest";
import voiceService from "./voiceService";

function installMediaRecorder() {
  let recorder;
  class FakeMediaRecorder extends EventTarget {
    static isTypeSupported = vi.fn((type) => type === "audio/webm;codecs=opus");

    state = "inactive";
    mimeType = "audio/webm;codecs=opus";

    constructor(stream) {
      super();
      this.stream = stream;
      recorder = this;
    }

    start() {
      this.state = "recording";
    }

    stop() {
      this.state = "inactive";
      const dataEvent = new Event("dataavailable");
      Object.defineProperty(dataEvent, "data", {
        value: new Blob(["recorded audio"], { type: this.mimeType }),
      });
      this.dispatchEvent(dataEvent);
      this.dispatchEvent(new Event("stop"));
    }
  }
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  return () => recorder;
}

afterEach(() => {
  vi.unstubAllGlobals();
  delete window.AudioContext;
  delete window.webkitAudioContext;
  delete navigator.mediaDevices;
});

describe("voiceService", () => {
  it("surfaces denied microphone permission with a user-facing explanation", async () => {
    const denied = Object.assign(new Error("denied"), { name: "NotAllowedError" });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockRejectedValue(denied) },
    });
    installMediaRecorder();

    await expect(voiceService.startRecording(vi.fn(), vi.fn()))
      .rejects.toThrow("Microphone permission was denied");
  });

  it("stops the stream and returns browser recordings as WAV for transcription", async () => {
    const track = { stop: vi.fn(), enabled: true };
    const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(stream) },
    });

    let recorder;
    const getRecorder = installMediaRecorder();
    const channel = Float32Array.from([0, 0.25, -0.25, 0.5]);
    window.AudioContext = class {
      async decodeAudioData() {
        return {
          duration: 4 / 16000,
          sampleRate: 16000,
          numberOfChannels: 1,
          length: 4,
          getChannelData: () => channel,
        };
      }

      async close() {}
    };

    let resolveAudio;
    const completed = new Promise((resolve) => { resolveAudio = resolve; });
    const recording = await voiceService.startRecording(resolveAudio, vi.fn());
    recorder = getRecorder();
    recording.stop();
    const audio = await completed;

    expect(audio.type).toBe("audio/wav");
    expect(new TextDecoder().decode(await audio.slice(0, 4).arrayBuffer())).toBe("RIFF");
    expect(track.stop).toHaveBeenCalledOnce();
    expect(recorder.state).toBe("inactive");
  });
});
