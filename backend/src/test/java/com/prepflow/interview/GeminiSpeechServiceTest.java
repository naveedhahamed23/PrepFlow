package com.prepflow.interview;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.ai.GeminiProperties;
import com.prepflow.ai.AiServiceException;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GeminiSpeechServiceTest {
    @Test
    void uploadsTranscribesAndDeletesTemporaryAudioAndSynthesizesSpeech() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        AtomicInteger deleteCount = new AtomicInteger();
        AtomicReference<String> transcriptionRequest = new AtomicReference<>();
        AtomicReference<String> ttsRequest = new AtomicReference<>();
        AtomicReference<String> apiKey = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        int port = server.getAddress().getPort();
        server.createContext("/upload/v1beta/files", exchange -> {
            apiKey.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            exchange.getResponseHeaders().add("x-goog-upload-url", "http://127.0.0.1:" + port + "/upload/chunk");
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        server.createContext("/upload/chunk", exchange -> respond(exchange,
                "{\"file\":{\"uri\":\"https://files.example.test/audio-1\",\"name\":\"files/audio-1\"}}"));
        server.createContext("/v1beta/interactions", exchange -> {
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            JsonNode request = mapper.readTree(body);
            if (request.path("model").asText().contains("transcribe")) {
                transcriptionRequest.set(body);
                respond(exchange, "{\"output_text\":\"I would inspect the query plan.\"}");
            } else {
                ttsRequest.set(body);
                respond(exchange, "{\"steps\":[{\"type\":\"model_output\",\"content\":[{\"type\":\"audio\",\"data\":\"AQID\"}]}]}");
            }
        });
        server.createContext("/v1beta/files/audio-1", exchange -> {
            if ("DELETE".equals(exchange.getRequestMethod())) deleteCount.incrementAndGet();
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        server.start();
        try {
            GeminiProperties properties = new GeminiProperties();
            properties.setKey("test-key-that-is-not-a-secret");
            properties.setBaseUrl("http://127.0.0.1:" + port + "/v1beta");
            GeminiSpeechService service = new GeminiSpeechService(properties, mapper);

            String transcript = service.transcribe(new byte[] {1, 2, 3}, "audio/webm;codecs=opus", "en-US");
            byte[] generatedAudio = service.synthesize("What did you learn?", "en-US");

            assertThat(transcript).isEqualTo("I would inspect the query plan.");
            assertThat(deleteCount).hasValue(1);
            assertThat(apiKey).hasValue("test-key-that-is-not-a-secret");
            JsonNode parsedRequest = mapper.readTree(transcriptionRequest.get());
            assertThat(parsedRequest.path("model").asText()).isEqualTo("models/gemini-3.5-transcribe");
            assertThat(parsedRequest.path("input").get(0).path("type").asText()).isEqualTo("file");
            assertThat(transcriptionRequest.get()).contains("\"file_uri\":\"https://files.example.test/audio-1\"");
            assertThat(transcriptionRequest.get()).contains("\"language_codes\":[\"en-US\"]");
            assertThat(ttsRequest.get()).contains("\"model\":\"gemini-3.8-flash-tts\"");
            assertThat(ttsRequest.get()).contains("professional interview tone");
            assertThat(generatedAudio).containsExactly((byte) 1, (byte) 2, (byte) 3);
        } finally {
            server.stop(0);
        }
    }

    @Test
    void rejectsUnsupportedAudioWithoutUploadingIt() {
        GeminiProperties properties = new GeminiProperties();
        properties.setKey("test-key-that-is-not-a-secret");
        GeminiSpeechService service = new GeminiSpeechService(properties, new ObjectMapper());

        assertThatThrownBy(() -> service.transcribe(new byte[] {1}, "application/octet-stream", "en-US"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("recording format");
        assertThatThrownBy(() -> service.transcribe(new byte[0], "audio/wav", "en-US"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Record an answer");
    }

    @Test
    void reportsProviderTranscriptionFailureAndStillDeletesUploadedAudio() throws Exception {
        AtomicInteger deleteCount = new AtomicInteger();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        int port = server.getAddress().getPort();
        server.createContext("/upload/v1beta/files", exchange -> {
            exchange.getResponseHeaders().add("x-goog-upload-url", "http://127.0.0.1:" + port + "/upload/chunk");
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        server.createContext("/upload/chunk", exchange -> respond(exchange,
                "{\"file\":{\"uri\":\"https://files.example.test/audio-1\",\"name\":\"files/audio-1\"}}"));
        server.createContext("/v1beta/interactions", exchange -> respond(exchange, 400,
                "{\"error\":{\"message\":\"provider detail must not be shown\"}}"));
        server.createContext("/v1beta/files/audio-1", exchange -> {
            if ("DELETE".equals(exchange.getRequestMethod())) deleteCount.incrementAndGet();
            exchange.sendResponseHeaders(200, -1);
            exchange.close();
        });
        server.start();
        try {
            GeminiProperties properties = new GeminiProperties();
            properties.setKey("test-key-that-is-not-a-secret");
            properties.setBaseUrl("http://127.0.0.1:" + port + "/v1beta");
            GeminiSpeechService service = new GeminiSpeechService(properties, new ObjectMapper());

            assertThatThrownBy(() -> service.transcribe(new byte[] {1, 2, 3}, "audio/wav", "en-US"))
                    .isInstanceOf(AiServiceException.class)
                    .hasMessageContaining("HTTP 400")
                    .hasMessageNotContaining("provider detail");
            assertThat(deleteCount).hasValue(1);
        } finally {
            server.stop(0);
        }
    }

    private static void respond(com.sun.net.httpserver.HttpExchange exchange, String body) throws IOException {
        respond(exchange, 200, body);
    }

    private static void respond(com.sun.net.httpserver.HttpExchange exchange, int status, String body) throws IOException {
        byte[] response = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, response.length);
        exchange.getResponseBody().write(response);
        exchange.close();
    }
}
