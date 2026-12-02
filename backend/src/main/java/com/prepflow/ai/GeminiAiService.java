package com.prepflow.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;

/**
 * GeminiAiService — communicates with the Google Gemini REST API.
 *
 * Responsibilities:
 *   1. Validate the API key is configured.
 *   2. Build the Gemini generateContent request JSON.
 *   3. Call the Gemini REST endpoint via Java's built-in HttpClient.
 *   4. Parse and return the text response.
 *   5. Handle all errors without exposing secrets or raw stack traces.
 *
 * This class is the ONLY place in the application that knows about Gemini.
 * The API key never leaves this class — it is never returned to callers,
 * never logged, and never included in any response DTO.
 *
 * Future: replace with a streaming implementation or official SDK when stable.
 */
@Service
public class GeminiAiService {

    private static final Logger log = LoggerFactory.getLogger(GeminiAiService.class);
    private static final int MAX_RETRIES = 2;
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(50);
    private static final Duration BASE_RETRY_DELAY = Duration.ofMillis(250);
    private static final Duration MAX_RETRY_DELAY = Duration.ofSeconds(10);

    private final GeminiProperties props;
    private final ObjectMapper mapper;
    private final HttpClient httpClient;

    @Autowired
    public GeminiAiService(GeminiProperties props) {
        this(props, new ObjectMapper(), HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build());
    }

    GeminiAiService(GeminiProperties props, ObjectMapper mapper, HttpClient httpClient) {
        this.props = props;
        this.mapper = mapper;
        this.httpClient = httpClient;
    }

    /**
     * Send a message to Gemini with the PrepFlow system instruction.
     *
     * @param systemInstruction the PrepFlow AI system instruction
     * @param userMessage       the user's message text
     * @return the AI-generated response text
     * @throws AiServiceException if Gemini is unavailable, misconfigured, or returns an error
     */
    public String generate(String systemInstruction, String userMessage) {
        validateApiKey();

        String requestBody = buildRequestJson(systemInstruction, userMessage);
        HttpResponse<String> response = sendWithRetries(props.getModel(), requestBody);

        String fallbackModel = props.getFallbackModel();
        if (isRetryableStatus(response.statusCode())
                && fallbackModel != null
                && !fallbackModel.isBlank()
                && !fallbackModel.equals(props.getModel())) {
            log.warn("Gemini primary model exhausted transient retries; attempting configured fallback: primary={} fallback={}",
                    props.getModel(), fallbackModel);
            response = sendOnce(fallbackModel, requestBody);
            log.info("Gemini fallback request completed: HTTP {} model={}", response.statusCode(), fallbackModel);
        }

        return parseResponse(response);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private HttpResponse<String> sendWithRetries(String model, String requestBody) {
        for (int retry = 0; ; retry++) {
            HttpResponse<String> response = sendOnce(model, requestBody);
            log.info("Gemini API request completed: HTTP {} model={} attempt={}",
                    response.statusCode(), model, retry + 1);
            if (!isRetryableStatus(response.statusCode()) || retry >= MAX_RETRIES) {
                return response;
            }

            Duration delay = retryDelay(response, retry);
            if (delay.compareTo(MAX_RETRY_DELAY) > 0) {
                log.warn("Gemini Retry-After exceeds retry budget; skipping another primary attempt: model={}", model);
                return response;
            }
            log.warn("Retrying transient Gemini response: HTTP {} model={} nextAttempt={} delayMs={}",
                    response.statusCode(), model, retry + 2, delay.toMillis());
            sleepBeforeRetry(delay);
        }
    }

    private HttpResponse<String> sendOnce(String model, String requestBody) {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(buildUrl(model)))
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", props.getKey())
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .timeout(REQUEST_TIMEOUT)
                .build();

        log.info("Gemini outbound request initiated: model={}", model);
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (HttpTimeoutException e) {
            log.error("Gemini outbound request timed out: {}", safeLogValue(e.getMessage(), 300));
            throw new AiServiceException("PrepFlow AI is temporarily unavailable. Please try again.");
        } catch (IOException e) {
            log.error("Gemini outbound request failed: exceptionType={} message={}",
                    e.getClass().getSimpleName(), safeLogValue(e.getMessage(), 300));
            throw new AiServiceException("PrepFlow AI is temporarily unavailable. Please try again.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Gemini outbound request interrupted: {}", safeLogValue(e.getMessage(), 300));
            throw new AiServiceException("PrepFlow AI request was interrupted. Please try again.");
        }
    }

    private boolean isRetryableStatus(int statusCode) {
        return statusCode == HttpStatus.TOO_MANY_REQUESTS.value()
                || statusCode == HttpStatus.SERVICE_UNAVAILABLE.value();
    }

    private Duration retryDelay(HttpResponse<?> response, int retry) {
        long backoffMillis = BASE_RETRY_DELAY.toMillis() * (1L << retry);
        long jitterMillis = ThreadLocalRandom.current().nextLong(backoffMillis + 1);
        Duration exponentialDelay = Duration.ofMillis(backoffMillis + jitterMillis);

        Optional<String> retryAfter = response.headers().firstValue("Retry-After");
        if (retryAfter.isEmpty()) return exponentialDelay;

        Optional<Duration> providerDelay = parseRetryAfter(retryAfter.get());
        if (providerDelay.isEmpty()) return exponentialDelay;

        Duration delay = providerDelay.get().compareTo(exponentialDelay) > 0
                ? providerDelay.get()
                : exponentialDelay;
        return delay;
    }

    private Optional<Duration> parseRetryAfter(String value) {
        try {
            long seconds = Long.parseLong(value.trim());
            if (seconds < 0) return Optional.empty();
            if (seconds > MAX_RETRY_DELAY.getSeconds()) return Optional.of(MAX_RETRY_DELAY.plusMillis(1));
            return Optional.of(Duration.ofSeconds(seconds));
        } catch (NumberFormatException ignored) {
            if (value.trim().matches("\\d+")) {
                return Optional.of(MAX_RETRY_DELAY.plusMillis(1));
            }
            try {
                Instant retryAt = ZonedDateTime.parse(value, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
                Duration delay = Duration.between(Instant.now(), retryAt);
                if (delay.isNegative()) return Optional.of(Duration.ZERO);
                if (delay.compareTo(MAX_RETRY_DELAY) > 0) return Optional.of(MAX_RETRY_DELAY.plusMillis(1));
                return Optional.of(delay);
            } catch (DateTimeParseException e) {
                return Optional.empty();
            }
        }
    }

    private void sleepBeforeRetry(Duration delay) {
        try {
            Thread.sleep(delay.toMillis());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiServiceException("PrepFlow AI request was interrupted. Please try again.");
        }
    }

    private void validateApiKey() {
        if (props.getKey() == null || props.getKey().isBlank()) {
            // Log as ERROR (not the key itself) so it is obvious in server logs
            log.error("GEMINI_API_KEY is not set. Set the GEMINI_API_KEY environment variable to enable AI features.");
            throw new AiServiceException("PrepFlow AI is not configured. Please contact the administrator.");
        }
    }

    private String buildUrl(String model) {
        return String.format("%s/models/%s:generateContent",
                props.getBaseUrl().replaceAll("/+$", ""), model);
    }

    /**
     * Build the Gemini generateContent request body JSON.
     *
     * Structure:
     * {
     *   "systemInstruction": { "parts": [{ "text": "..." }] },
     *   "contents": [{ "role": "user", "parts": [{ "text": "..." }] }],
     *   "generationConfig": { "temperature": 0.7, "maxOutputTokens": 8192 }
     * }
     */
    private String buildRequestJson(String systemInstruction, String userMessage) {
        try {
            ObjectNode root = mapper.createObjectNode();

            // System instruction
            if (systemInstruction != null && !systemInstruction.isBlank()) {
                ObjectNode sysNode = mapper.createObjectNode();
                ArrayNode sysParts = mapper.createArrayNode();
                sysParts.add(mapper.createObjectNode().put("text", systemInstruction));
                sysNode.set("parts", sysParts);
                root.set("systemInstruction", sysNode);
            }

            // User message
            ArrayNode contents = mapper.createArrayNode();
            ObjectNode userContent = mapper.createObjectNode();
            userContent.put("role", "user");
            ArrayNode userParts = mapper.createArrayNode();
            userParts.add(mapper.createObjectNode().put("text", userMessage));
            userContent.set("parts", userParts);
            contents.add(userContent);
            root.set("contents", contents);

            // Generation config
            ObjectNode genConfig = mapper.createObjectNode();
            genConfig.put("temperature", 0.7);
            genConfig.put("maxOutputTokens", 8192);
            root.set("generationConfig", genConfig);

            return mapper.writeValueAsString(root);
        } catch (Exception e) {
            throw new AiServiceException("Failed to build AI request. Please try again.");
        }
    }

    /**
     * Parse the Gemini generateContent response.
     *
     * Expected structure:
     * {
     *   "candidates": [{
     *     "content": { "parts": [{ "text": "..." }] }
     *   }]
     * }
     */
    private String parseResponse(HttpResponse<String> response) {
        int statusCode = response.statusCode();

        if (statusCode < 200 || statusCode >= 300) {
            ProviderError providerError = providerError(response.body());
            log.error("Gemini API request failed: HTTP {} category={} providerStatus={} providerMessage={}",
                    statusCode, errorCategory(statusCode), providerError.status(), providerError.message());
            if (statusCode == 401 || statusCode == 403) {
                throw new AiServiceException("PrepFlow AI authentication failed. Please contact the administrator.");
            }
            if (statusCode == 429) {
                throw new AiServiceException(
                        "PrepFlow AI is temporarily busy. Please try again in a moment.",
                        HttpStatus.TOO_MANY_REQUESTS.value());
            }
            if (statusCode == 400) {
                throw new AiServiceException(
                        "PrepFlow AI could not process the request. Please rephrase and try again.",
                        HttpStatus.BAD_REQUEST.value());
            }
            if (statusCode == 404) {
                throw new AiServiceException("PrepFlow AI could not process the request. Please rephrase and try again.");
            }
            if (statusCode >= 500) {
                throw new AiServiceException("PrepFlow AI is temporarily unavailable. Please try again.");
            }
            throw new AiServiceException("PrepFlow AI returned an unexpected error. Please try again.");
        }

        try {
            JsonNode root = mapper.readTree(response.body());
            JsonNode candidates = root.path("candidates");
            if (candidates.isArray() && !candidates.isEmpty()) {
                JsonNode candidate = candidates.get(0);
                JsonNode parts = candidate.path("content").path("parts");
                if (parts.isArray()) {
                    for (JsonNode part : parts) {
                        String text = part.path("text").asText();
                        if (!text.isBlank()) return text;
                    }
                }
                String finishReason = candidate.path("finishReason").asText("unknown");
                String blockReason = root.path("promptFeedback").path("blockReason").asText("none");
                log.warn("Gemini response contained no text. finishReason={} blockReason={}", finishReason, blockReason);
            } else {
                log.warn("Gemini response contained no candidates.");
            }
            throw new AiServiceException("PrepFlow AI could not generate a response for that message. Please try rephrasing.");
        } catch (AiServiceException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to parse Gemini API response ({}).", e.getClass().getSimpleName());
            throw new AiServiceException("PrepFlow AI returned an unreadable response. Please try again.");
        }
    }

    private ProviderError providerError(String body) {
        try {
            JsonNode error = mapper.readTree(body).path("error");
            String status = safeLogValue(error.path("status").asText("unknown"), 80);
            String message = safeLogValue(error.path("message").asText("No provider error message."), 500);
            return new ProviderError(status, message);
        } catch (Exception e) {
            return new ProviderError("unavailable", "Non-JSON provider error body omitted.");
        }
    }

    private String errorCategory(int statusCode) {
        if (statusCode == 401 || statusCode == 403) return "authentication";
        if (statusCode == 429) return "quota-or-rate-limit";
        if (statusCode == 400) return "invalid-request-or-model";
        if (statusCode == 404) return "model-or-endpoint-not-found";
        if (statusCode >= 500) return "provider-server-error";
        return "unexpected-http-error";
    }

    private String safeLogValue(String value, int maxLength) {
        String sanitized = (value == null ? "No diagnostic message." : value)
                .replace(props.getKey(), "[REDACTED]")
                .replaceAll("(?i)AIza[0-9A-Za-z_-]{20,}", "[REDACTED]")
                .replaceAll("(?i)([?&]key=)[^&\\s\"']+", "$1[REDACTED]")
                .replaceAll("(?i)(x-goog-api-key\\s*[:=]\\s*)[^,;\\s]+", "$1[REDACTED]")
                .replaceAll("(?i)\\bBearer\\s+[^\\s,;]+", "Bearer [REDACTED]")
                .replaceAll("\\s+", " ")
                .trim();
        return sanitized.length() <= maxLength ? sanitized : sanitized.substring(0, maxLength);
    }

    private record ProviderError(String status, String message) {}
}
