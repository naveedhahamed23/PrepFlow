package com.prepflow.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed binding for all gemini.api.* properties from application.properties.
 * Values are injected from environment variables via the property placeholder:
 *   gemini.api.key  → ${GEMINI_API_KEY}
 *   gemini.api.model → ${GEMINI_MODEL}
 *
 * The API key is NEVER exposed to the frontend or logged.
 */
@ConfigurationProperties(prefix = "gemini.api")
public class GeminiProperties {

    /** API key — read from GEMINI_API_KEY env var. Never log or return this value. */
    private String key;

    /** Primary text-generation model. */
    private String model = "gemini-3.5-flash-lite";

    /** Optional model used once after primary transient failures. */
    private String fallbackModel;

    /** Gemini REST base URL */
    private String baseUrl = "https://generativelanguage.googleapis.com/v1beta";

    private String transcriptionModel = "gemini-3.5-transcribe";
    private String speechModel = "gemini-3.8-flash-tts";
    private String speechVoice = "Kore";

    public String getKey() { return key; }
    public void setKey(String key) { this.key = key; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String getFallbackModel() { return fallbackModel; }
    public void setFallbackModel(String fallbackModel) { this.fallbackModel = fallbackModel; }

    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

    public String getTranscriptionModel() { return transcriptionModel; }
    public void setTranscriptionModel(String transcriptionModel) { this.transcriptionModel = transcriptionModel; }

    public String getSpeechModel() { return speechModel; }
    public void setSpeechModel(String speechModel) { this.speechModel = speechModel; }

    public String getSpeechVoice() { return speechVoice; }
    public void setSpeechVoice(String speechVoice) { this.speechVoice = speechVoice; }
}
