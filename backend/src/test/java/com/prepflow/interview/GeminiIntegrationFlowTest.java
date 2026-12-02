package com.prepflow.interview;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.prepflow.activity.ActivityRepository;
import com.prepflow.ai.AiChatRequest;
import com.prepflow.ai.AiService;
import com.prepflow.ai.GeminiAiService;
import com.prepflow.ai.GeminiProperties;
import com.prepflow.ai.PrepFlowContextBuilder;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GeminiIntegrationFlowTest {
    private static final String TEST_KEY = "local-test-key-not-a-credential";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Test
    void assistantChatUsesTheConfiguredKeyHeaderAndParsesGenerateContentResponse() throws Exception {
        try (LocalGeminiServer server = new LocalGeminiServer("OK")) {
            GeminiAiService gemini = gemini(server);
            AiService assistant = new AiService(gemini, new PrepFlowContextBuilder());
            AiChatRequest request = new AiChatRequest();
            request.setMessage("Reply with exactly OK");

            assertThat(assistant.chat(request, "test-user").getMessage()).isEqualTo("OK");
            assertRequestMatchesKnownGoodFormat(server);
            JsonNode body = MAPPER.readTree(server.requestBody.get());
            assertThat(body.path("contents").get(0).path("parts").get(0).path("text").asText())
                    .isEqualTo("Reply with exactly OK");
        }
    }

    @Test
    void interviewStartUsesTheSameConfiguredGeminiRequestAdapter() throws Exception {
        String opening = "{\"text\":\"Welcome. Tell me about your approach.\",\"shouldFinish\":false}";
        String followUp = "{\"text\":\"How did you verify the result?\",\"shouldFinish\":false}";
        try (LocalGeminiServer server = new LocalGeminiServer(opening, followUp)) {
            InterviewSessionRepository sessions = mock(InterviewSessionRepository.class);
            UserRepository users = mock(UserRepository.class);
            ActivityRepository activities = mock(ActivityRepository.class);
            GeminiSpeechService speech = mock(GeminiSpeechService.class);
            AtomicReference<InterviewSession> savedSession = new AtomicReference<>();
            User owner = new User();
            when(users.findById("test-user")).thenReturn(Optional.of(owner));
            when(sessions.save(any(InterviewSession.class))).thenAnswer(invocation -> {
                InterviewSession session = invocation.getArgument(0);
                if (session.getId() == null) ReflectionTestUtils.setField(session, "id", "text-interview-session");
                savedSession.set(session);
                return session;
            });
            when(sessions.findOwnedForUpdate("text-interview-session", "test-user"))
                    .thenAnswer(invocation -> Optional.of(savedSession.get()));
            InterviewService interview = new InterviewService(
                    sessions, users, activities, gemini(server), speech, MAPPER);

            InterviewSessionResponse response = interview.start("test-user", new InterviewService.StartRequest(
                    "technical", null, "dsa", null, "medium", 15, "text", "en-US"));

            assertThat(response.transcript()).singleElement()
                    .satisfies(turn -> assertThat(turn.text()).isEqualTo("Welcome. Tell me about your approach."));
            assertRequestMatchesKnownGoodFormat(server);

            InterviewSessionResponse followUpResponse = interview.answer(
                    "test-user",
                    response.id(),
                    new InterviewService.AnswerRequest("I compared the results against a baseline.", UUID.randomUUID().toString()));

            assertThat(followUpResponse.error()).isNull();
            assertThat(followUpResponse.transcript()).last()
                    .satisfies(turn -> assertThat(turn.text()).isEqualTo("How did you verify the result?"));
            assertThat(server.requestPaths).containsExactly(
                    "/v1beta/models/gemini-3.5-flash-lite:generateContent",
                    "/v1beta/models/gemini-3.5-flash-lite:generateContent");
        }
    }

    private GeminiAiService gemini(LocalGeminiServer server) {
        GeminiProperties properties = new GeminiProperties();
        properties.setKey(TEST_KEY);
        properties.setModel("gemini-3.5-flash-lite");
        properties.setFallbackModel("");
        properties.setBaseUrl(server.baseUrl());
        return new GeminiAiService(properties);
    }

    private void assertRequestMatchesKnownGoodFormat(LocalGeminiServer server) {
        assertThat(server.method.get()).isEqualTo("POST");
        URI uri = URI.create(server.requestUri.get());
        assertThat(uri.getPath()).isEqualTo("/v1beta/models/gemini-3.5-flash-lite:generateContent");
        assertThat(uri.getRawQuery()).isNull();
        assertThat(server.apiKeyHeader.get()).isEqualTo(TEST_KEY);
        assertThat(server.contentType.get()).startsWith("application/json");
        JsonNode body;
        try {
            body = MAPPER.readTree(server.requestBody.get());
        } catch (IOException e) {
            throw new AssertionError("Gemini request body was not valid JSON.", e);
        }
        assertThat(body.path("contents").isArray()).isTrue();
        assertThat(body.path("systemInstruction").path("parts").isArray()).isTrue();
    }

    private static final class LocalGeminiServer implements AutoCloseable {
        private final HttpServer server;
        private final List<String> generatedTexts;
        private final AtomicReference<String> method = new AtomicReference<>();
        private final AtomicReference<String> requestUri = new AtomicReference<>();
        private final AtomicReference<String> apiKeyHeader = new AtomicReference<>();
        private final AtomicReference<String> contentType = new AtomicReference<>();
        private final AtomicReference<String> requestBody = new AtomicReference<>();
        private final List<String> requestPaths = new CopyOnWriteArrayList<>();
        private int responseIndex;

        private LocalGeminiServer(String... generatedTexts) throws IOException {
            this.generatedTexts = List.of(generatedTexts);
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", this::handle);
            server.start();
        }

        private String baseUrl() {
            return "http://127.0.0.1:" + server.getAddress().getPort() + "/v1beta";
        }

        private void handle(HttpExchange exchange) throws IOException {
            method.set(exchange.getRequestMethod());
            requestUri.set(exchange.getRequestURI().toString());
            requestPaths.add(exchange.getRequestURI().getPath());
            apiKeyHeader.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            contentType.set(exchange.getRequestHeaders().getFirst("Content-Type"));
            requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));

            String generatedText = generatedTexts.get(Math.min(responseIndex++, generatedTexts.size() - 1));
            ObjectNode response = MAPPER.createObjectNode();
            response.putArray("candidates").addObject()
                    .putObject("content").putArray("parts").addObject()
                    .put("text", generatedText);
            byte[] bytes = response.toString().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, bytes.length);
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
