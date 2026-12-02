const MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/webm",
  "audio/ogg",
];
const TARGET_SAMPLE_RATE = 16000;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 5 * 60;

function stopTracks(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function microphoneError(error) {
  switch (error?.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return new Error("Microphone permission was denied. Allow microphone access in your browser, or switch to text answers.");
    case "NotFoundError":
    case "DevicesNotFoundError":
      return new Error("No microphone was found. Connect a microphone or switch to text answers.");
    case "NotReadableError":
    case "TrackStartError":
      return new Error("The microphone is busy or unavailable. Close other recording apps and try again.");
    case "SecurityError":
      return new Error("Microphone access is blocked by this page's security settings. Use HTTPS or localhost.");
    default:
      return new Error("Microphone access is unavailable. Check your browser settings or switch to text answers.");
  }
}

function encodeWav(samples) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset, text) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, samples.length * 2, true);

  for (let index = 0; index < samples.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(44 + index * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return buffer;
}

async function prepareAudioForTranscription(audio) {
  const mimeType = audio.type.toLowerCase().split(";", 1)[0];
  if (mimeType === "audio/wav" || mimeType === "audio/x-wav") {
    if (audio.size > MAX_AUDIO_BYTES) {
      throw new Error("The recording is too large to transcribe. Record a shorter answer and try again.");
    }
    return new Blob([audio], { type: "audio/wav" });
  }
  if (audio.size > MAX_AUDIO_BYTES) {
    throw new Error("The recording is too large to prepare. Record a shorter answer and try again.");
  }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    throw new Error("This browser cannot prepare the recording for transcription. Switch to text answers.");
  }

  const context = new AudioContextConstructor();
  let decoded;
  try {
    decoded = await context.decodeAudioData(await audio.arrayBuffer());
  } catch {
    throw new Error("The browser could not decode this recording. Try another recording or switch to text.");
  } finally {
    await context.close();
  }

  const sampleCount = Math.ceil(decoded.duration * TARGET_SAMPLE_RATE);
  if (sampleCount === 0) throw new Error("No audio was captured. Record your answer and try again.");
  if (decoded.duration > MAX_AUDIO_SECONDS || 44 + sampleCount * 2 > MAX_AUDIO_BYTES) {
    throw new Error("Recordings must be five minutes or shorter. Record a shorter answer and try again.");
  }

  const channels = Array.from({ length: decoded.numberOfChannels }, (_, index) => decoded.getChannelData(index));
  const samples = new Float32Array(sampleCount);
  const rateRatio = decoded.sampleRate / TARGET_SAMPLE_RATE;
  for (let index = 0; index < sampleCount; index += 1) {
    const sourcePosition = index * rateRatio;
    const lower = Math.floor(sourcePosition);
    const upper = Math.min(lower + 1, decoded.length - 1);
    const fraction = sourcePosition - lower;
    let value = 0;
    channels.forEach((channel) => {
      value += channel[lower] * (1 - fraction) + channel[upper] * fraction;
    });
    samples[index] = value / channels.length;
  }

  return new Blob([encodeWav(samples)], { type: "audio/wav" });
}

const voiceService = {
  isSupported() {
    return Boolean(
      typeof navigator !== "undefined" &&
        navigator.mediaDevices?.getUserMedia &&
        typeof MediaRecorder !== "undefined",
    );
  },

  async startRecording(onRecordingComplete, onRecordingError) {
    if (!voiceService.isSupported()) {
      throw new Error("Voice recording is not supported in this browser. You can answer by text.");
    }
    if (typeof onRecordingComplete !== "function" || typeof onRecordingError !== "function") {
      throw new Error("Recording callbacks are required.");
    }

    const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    if (!window.isSecureContext && !isLocalhost) {
      throw new Error("Microphone access requires HTTPS or localhost. You can answer by text.");
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks = [];
      let isDisposed = false;
      let isFinalizing = false;
      const reportError = (error) => {
        stopTracks(stream);
        if (!isDisposed) onRecordingError(error);
      };

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      });
      recorder.addEventListener("error", (event) => {
        reportError(microphoneError(event.error));
      }, { once: true });
      recorder.addEventListener("stop", async () => {
        stopTracks(stream);
        if (isDisposed || isFinalizing) return;
        isFinalizing = true;
        const audio = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
        if (audio.size === 0) {
          reportError(new Error("No audio was captured. Record your answer and try again."));
          return;
        }
        try {
          onRecordingComplete(await prepareAudioForTranscription(audio));
        } catch (error) {
          onRecordingError(error);
        }
      }, { once: true });
      recorder.start(1000);

      return {
        pause: () => {
          if (recorder.state === "recording") recorder.pause();
        },
        resume: () => {
          if (recorder.state === "paused") recorder.resume();
        },
        setMuted: (muted) => stream.getAudioTracks().forEach((track) => {
          track.enabled = !muted;
        }),
        stop: () => {
          if (recorder.state !== "inactive") recorder.stop();
        },
        dispose: () => {
          isDisposed = true;
          if (recorder.state !== "inactive") recorder.stop();
          stopTracks(stream);
        },
        get state() {
          return recorder.state;
        },
      };
    } catch (error) {
      stopTracks(stream);
      if (error instanceof Error && error.message !== "The browser could not decode this recording. Try another recording or switch to text.") {
        throw microphoneError(error);
      }
      throw error;
    }
  },
};

export default voiceService;
