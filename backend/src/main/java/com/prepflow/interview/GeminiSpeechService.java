package com.prepflow.interview;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.prepflow.ai.AiServiceException;
import com.prepflow.ai.GeminiProperties;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class GeminiSpeechService {
    private static final Logger log = LoggerFactory.getLogger(GeminiSpeechService.class);
    private static final long MAX_AUDIO_BYTES = 10L * 1024 * 1024;
    private final GeminiProperties properties;
    private final ObjectMapper mapper;
    private final HttpClient httpClient;

    @Autowired
    public GeminiSpeechService(GeminiProperties properties, ObjectMapper mapper) {
        this(properties, mapper, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build());
    }

    GeminiSpeechService(GeminiProperties properties, ObjectMapper mapper, HttpClient httpClient) {
        this.properties = properties;
        this.mapper = mapper;
        this.httpClient = httpClient;
    }

    public String transcribe(byte[] audio, String mimeType, String language) {
        validateAudio(audio, mimeType);
        validateApiKey();
        String fileName = null;
        String result = null;
        RuntimeException operationError = null;
        try {
            UploadedFile file = upload(audio, normalizedMimeType(mimeType));
            fileName = file.name();
            result = transcribeFile(file.uri(), language);
        } catch (RuntimeException e) {
            operationError = e;
        }

        if (fileName != null) {
            try {
                delete(fileName);
            } catch (RuntimeException e) {
                log.error("Gemini temporary audio could not be deleted; file identifier: {}", fileName);
                if (operationError != null) e.addSuppressed(operationError);
                throw new AiServiceException(
                        "Temporary audio removal could not be confirmed. Use text input or try voice again later.", e);
            }
        }
        if (operationError != null) throw operationError;
        if (result == null || result.isBlank()) {
            throw new AiServiceException("No speech was detected. Try again or enter your answer as text.");
        }
        return result.trim();
    }

    public byte[] synthesize(String text, String language) {
        if (text == null || text.isBlank()) throw new IllegalArgumentException("Text is required for voice playback.");
        if (text.length() > 5000) throw new IllegalArgumentException("Voice playback text must be 5,000 characters or fewer.");
        validateApiKey();
        ObjectNode root = mapper.createObjectNode();
        root.put("model", properties.getSpeechModel());
        ArrayNode input = root.putArray("input");
        ObjectNode userInput = input.addObject();
        userInput.put("type", "user_input");
        ObjectNode content = userInput.putArray("content").addObject();
        content.put("type", "text");
        content.put("text", text);
        content.putArray("annotations").addObject()
                .put("type", "speech_metadata")
                .put("style", speechStyle(language));
        root.putObject("response_format").put("type", "audio");
        root.putObject("generation_config").putArray("speech_config").addObject()
                .put("voice", properties.getSpeechVoice());

        JsonNode response = postJson(interactionsUrl(), root, true);
        JsonNode steps = response.path("steps");
        if (steps.isArray()) {
            for (int i = steps.size() - 1; i >= 0; i--) {
                JsonNode contentItems = steps.get(i).path("content");
                if (!contentItems.isArray()) continue;
                for (JsonNode item : contentItems) {
                    if ("audio".equals(item.path("type").asText()) && !item.path("data").asText().isBlank()) {
                        try {
                            return Base64.getDecoder().decode(item.path("data").asText());
                        } catch (IllegalArgumentException e) {
                            throw new AiServiceException("Gemini returned an unreadable voice response.", e);
                        }
                    }
                }
            }
        }
        JsonNode outputAudio = response.path("output_audio").path("data");
        if (!outputAudio.isMissingNode() && !outputAudio.asText().isBlank()) {
            try {
                return Base64.getDecoder().decode(outputAudio.asText());
            } catch (IllegalArgumentException e) {
                throw new AiServiceException("Gemini returned an unreadable voice response.", e);
            }
        }
        throw new AiServiceException("Gemini did not return voice audio. Text responses remain available.");
    }

    private UploadedFile upload(byte[] audio, String mimeType) {
        String uploadEndpoint = baseUrl().replaceFirst("/v1beta$", "") + "/upload/v1beta/files";
        ObjectNode metadata = mapper.createObjectNode();
        metadata.putObject("file").put("display_name", "prepflow-interview-" + UUID.randomUUID());
        HttpRequest start = HttpRequest.newBuilder()
                .uri(URI.create(uploadEndpoint))
                .timeout(Duration.ofSeconds(30))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", properties.getKey())
                .header("X-Goog-Upload-Protocol", "resumable")
                .header("X-Goog-Upload-Command", "start")
                .header("X-Goog-Upload-Header-Content-Length", String.valueOf(audio.length))
                .header("X-Goog-Upload-Header-Content-Type", mimeType)
                .POST(HttpRequest.BodyPublishers.ofString(metadata.toString()))
                .build();
        HttpResponse<String> started = send(start);
        requireSuccess(started.statusCode());
        String uploadUrl = started.headers().firstValue("x-goog-upload-url")
                .orElseThrow(() -> new AiServiceException("Gemini did not provide an audio upload URL."));
        HttpRequest finish = HttpRequest.newBuilder()
                .uri(URI.create(uploadUrl))
                .timeout(Duration.ofSeconds(60))
                .header("Content-Type", mimeType)
                .header("X-Goog-Upload-Offset", "0")
                .header("X-Goog-Upload-Command", "upload, finalize")
                .POST(HttpRequest.BodyPublishers.ofByteArray(audio))
                .build();
        JsonNode body = parseJson(send(finish), "Gemini audio upload");
        JsonNode file = body.path("file");
        String fileUri = file.path("uri").asText();
        String name = file.path("name").asText();
        if (fileUri.isBlank() || name.isBlank()) {
            throw new AiServiceException("Gemini did not confirm the temporary audio upload.");
        }
        return new UploadedFile(fileUri, name);
    }

    private String transcribeFile(String fileUri, String language) {
        ObjectNode request = mapper.createObjectNode();
        request.put("model", "models/" + properties.getTranscriptionModel());
        request.putArray("input").addObject().put("type", "file").put("file_uri", fileUri);
        ObjectNode transcriptionConfig = request.putObject("generation_config")
                .putObject("transcription_config");
        transcriptionConfig.putArray("language_codes").add(language);
        JsonNode response = postJson(interactionsUrl(), request, true);
        String text = response.path("output_text").asText();
        if (!text.isBlank()) return text;
        JsonNode outputs = response.path("outputs");
        if (outputs.isArray()) {
            for (JsonNode output : outputs) {
                if ("text".equals(output.path("type").asText())) return output.path("text").asText();
            }
        }
        return "";
    }

    private void delete(String fileName) {
        String path = fileName.startsWith("/") ? fileName.substring(1) : fileName;
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl() + "/" + path))
                .timeout(Duration.ofSeconds(20))
                .header("x-goog-api-key", properties.getKey())
                .DELETE()
                .build();
        HttpResponse<String> response = send(request);
        if (response.statusCode() != 200 && response.statusCode() != 204) requireSuccess(response.statusCode());
    }

    private JsonNode postJson(String url, JsonNode body, boolean useApiKeyHeader) {
        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(90))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()));
        if (useApiKeyHeader) builder.header("x-goog-api-key", properties.getKey());
        return parseJson(send(builder.build()), "Gemini speech request");
    }

    private JsonNode parseJson(HttpResponse<String> response, String operation) {
        requireSuccess(response.statusCode());
        try {
            return mapper.readTree(response.body());
        } catch (IOException e) {
            throw new AiServiceException(operation + " returned an unreadable response.", e);
        }
    }

    private HttpResponse<String> send(HttpRequest request) {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (IOException e) {
            throw new AiServiceException("Gemini speech services are temporarily unavailable. Try text input.", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiServiceException("The Gemini speech request was interrupted.", e);
        }
    }

    private void requireSuccess(int status) {
        if (status < 200 || status >= 300) {
            throw new AiServiceException("Gemini speech services returned an error (HTTP " + status + "). Try text input.");
        }
    }

    private void validateAudio(byte[] audio, String mimeType) {
        if (audio == null || audio.length == 0) throw new IllegalArgumentException("Record an answer before submitting it.");
        if (audio.length > MAX_AUDIO_BYTES) throw new IllegalArgumentException("Audio recordings must be 10 MB or smaller.");
        String normalized = normalizedMimeType(mimeType);
        if (!normalized.startsWith("audio/")) throw new IllegalArgumentException("The recording format is not supported.");
        if (!java.util.Set.of("audio/webm", "audio/ogg", "audio/wav", "audio/mp4", "audio/mpeg", "audio/aac")
                .contains(normalized)) {
            throw new IllegalArgumentException("Use a WebM, Ogg, WAV, MP4, MP3, or AAC audio recording.");
        }
    }

    private String normalizedMimeType(String mimeType) {
        if (mimeType == null || mimeType.isBlank()) return "audio/webm";
        String normalized = mimeType.toLowerCase(Locale.ROOT).split(";", 2)[0].trim();
        return normalized.isBlank() ? "audio/webm" : normalized;
    }

    private String speechStyle(String language) {
        return switch (language) {
            case "hi-IN" -> "Speak naturally in Hindi (India) with a clear, professional interview tone.";
            default -> "Speak naturally in English with a clear, professional interview tone.";
        };
    }

    private void validateApiKey() {
        if (properties.getKey() == null || properties.getKey().isBlank()) {
            throw new AiServiceException("Gemini speech services are not configured. Use text input or contact the administrator.");
        }
    }

    private String interactionsUrl() {
        return baseUrl() + "/interactions";
    }

    private String baseUrl() {
        return properties.getBaseUrl().replaceAll("/+$", "");
    }

    private record UploadedFile(String uri, String name) {}
}
