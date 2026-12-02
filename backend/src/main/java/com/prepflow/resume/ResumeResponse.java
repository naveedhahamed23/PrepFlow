package com.prepflow.resume;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Instant;

public record ResumeResponse(
        String id,
        String name,
        String template,
        JsonNode data,
        JsonNode analysis,
        String originalFileName,
        Instant createdAt,
        Instant updatedAt
) {}
