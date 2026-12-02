package com.prepflow.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GeminiAiServiceTest {
    private static final String TEST_KEY = "local-test-key-not-a-credential";
    private static final String PRIMARY_MODEL = "gemini-3.5-flash-lite";
    private static final String FALLBACK_MODEL = "gemini-4-hydrogen";

    @Test
    void returnsSuccessfulPrimaryModelResponseWithoutCallingFallback() throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(response(200, "Primary response"))) {
            GeminiAiService service = service(server, FALLBACK_MODEL);

            assertThat(service.generate("system", "hello")).isEqualTo("Primary response");
            assertThat(server.requestPaths()).containsExactly("/v1beta/models/" + PRIMARY_MODEL + ":generateContent");
        }
    }

    @Test
    void retriesPrimary503AndReturnsTheSuccessfulRetry() throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(
                response(503, "unavailable"), response(200, "Recovered"))) {
            GeminiAiService service = service(server, FALLBACK_MODEL);

            assertThat(service.generate("system", "hello")).isEqualTo("Recovered");
            assertThat(server.requestPaths()).containsExactly(
                    "/v1beta/models/" + PRIMARY_MODEL + ":generateContent",
                    "/v1beta/models/" + PRIMARY_MODEL + ":generateContent");
        }
    }

    @Test
    void triesConfiguredFallbackOnceAfterPrimaryRetriesAreExhausted() throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(
                response(503, "unavailable"),
                response(503, "unavailable"),
                response(503, "unavailable"),
                response(200, "Fallback response"))) {
            GeminiAiService service = service(server, FALLBACK_MODEL);

            assertThat(service.generate("system", "hello")).isEqualTo("Fallback response");
            assertThat(server.requestPaths()).containsExactly(
                    "/v1beta/models/" + PRIMARY_MODEL + ":generateContent",
                    "/v1beta/models/" + PRIMARY_MODEL + ":generateContent",
                    "/v1beta/models/" + PRIMARY_MODEL + ":generateContent",
                    "/v1beta/models/" + FALLBACK_MODEL + ":generateContent");
        }
    }

    @Test
    void retries429AtMostTwiceAndPropagatesTheRateLimitStatus() throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(
                response(429, "rate limited"),
                response(429, "rate limited"),
                response(429, "rate limited"))) {
            GeminiAiService service = service(server, "");

            assertThatThrownBy(() -> service.generate("system", "hello"))
                    .isInstanceOf(AiServiceException.class)
                    .satisfies(error -> {
                        AiServiceException aiError = (AiServiceException) error;
                        assertThat(aiError.getStatusCode()).isEqualTo(429);
                        assertThat(aiError).hasMessageContaining("temporarily busy");
                    });
            assertThat(server.requestPaths()).hasSize(3);
        }
    }

    @Test
    void honorsRetryAfterBeforeRetrying() throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(
                response(429, "rate limited", "1"), response(200, "Recovered"))) {
            GeminiAiService service = service(server, "");
            long startedAt = System.nanoTime();

            assertThat(service.generate("system", "hello")).isEqualTo("Recovered");

            assertThat(Duration.ofNanos(System.nanoTime() - startedAt).toMillis()).isGreaterThanOrEqualTo(900);
            assertThat(server.requestPaths()).hasSize(2);
        }
    }

    @Test
    void doesNotRetryMalformedRequestsOrForbiddenResponses() throws Exception {
        assertNonRetryableStatus(400);
        assertNonRetryableStatus(403);
    }

    @Test
    void returnsSafeFallbackFailureAfterPrimaryAndFallbackBothFail() throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(
                response(503, "unavailable"),
                response(503, "unavailable"),
                response(503, "unavailable"),
                response(503, "unavailable"))) {
            GeminiAiService service = service(server, FALLBACK_MODEL);

            assertThatThrownBy(() -> service.generate("system", "hello"))
                    .isInstanceOf(AiServiceException.class)
                    .satisfies(error -> {
                        AiServiceException aiError = (AiServiceException) error;
                        assertThat(aiError.getStatusCode()).isEqualTo(503);
                        assertThat(aiError).hasMessage("PrepFlow AI is temporarily unavailable. Please try again.");
                    });
            assertThat(server.requestPaths()).hasSize(4);
            assertThat(server.requestPaths().getLast())
                    .isEqualTo("/v1beta/models/" + FALLBACK_MODEL + ":generateContent");
        }
    }

    private void assertNonRetryableStatus(int status) throws Exception {
        try (StubGeminiServer server = new StubGeminiServer(response(status, "client error"))) {
            GeminiAiService service = service(server, FALLBACK_MODEL);

            assertThatThrownBy(() -> service.generate("system", "hello"))
                    .isInstanceOf(AiServiceException.class)
                    .satisfies(error -> assertThat(((AiServiceException) error).getStatusCode())
                            .isEqualTo(status == 400 ? 400 : 503));
            assertThat(server.requestPaths()).hasSize(1);
        }
    }

    private GeminiAiService service(StubGeminiServer server, String fallbackModel) {
        GeminiProperties properties = new GeminiProperties();
        properties.setKey(TEST_KEY);
        properties.setModel(PRIMARY_MODEL);
        properties.setFallbackModel(fallbackModel);
        properties.setBaseUrl(server.baseUrl());
        return new GeminiAiService(properties, new ObjectMapper(), HttpClient.newHttpClient());
    }

    private static StubResponse response(int status, String text) {
        return new StubResponse(status, text, null);
    }

    private static StubResponse response(int status, String text, String retryAfter) {
        return new StubResponse(status, text, retryAfter);
    }

    private record StubResponse(int status, String text, String retryAfter) {}

    private static final class StubGeminiServer implements AutoCloseable {
        private final HttpServer server;
        private final List<StubResponse> responses;
        private final AtomicInteger responseIndex = new AtomicInteger();
        private final List<String> requestPaths = new CopyOnWriteArrayList<>();

        private StubGeminiServer(StubResponse... responses) throws IOException {
            this.responses = new ArrayList<>(List.of(responses));
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", this::handle);
            server.start();
        }

        private String baseUrl() {
            return "http://127.0.0.1:" + server.getAddress().getPort() + "/v1beta";
        }

        private List<String> requestPaths() {
            return requestPaths;
        }

        private void handle(HttpExchange exchange) throws IOException {
            exchange.getRequestBody().readAllBytes();
            requestPaths.add(exchange.getRequestURI().getPath());
            int index = responseIndex.getAndIncrement();
            StubResponse stub = responses.get(Math.min(index, responses.size() - 1));
            String body = stub.status() >= 200 && stub.status() < 300
                    ? "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"" + stub.text() + "\"}]}}]}"
                    : "{\"error\":{\"status\":\"UNAVAILABLE\",\"message\":\"" + stub.text() + "\"}}";
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            if (stub.retryAfter() != null) {
                exchange.getResponseHeaders().set("Retry-After", stub.retryAfter());
            }
            exchange.sendResponseHeaders(stub.status(), bytes.length);
            try (var output = exchange.getResponseBody()) {
                output.write(bytes);
            }
        }

        @Override
        public void close() {
            server.stop(0);
        }
    }
}
