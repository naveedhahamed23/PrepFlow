package com.prepflow.ai;

import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AiControllerTest {

    @Test
    void preservesRateLimitStatusAndSafeMessageForTheFrontend() {
        AiService aiService = mock(AiService.class);
        when(aiService.chat(any(), anyString()))
                .thenThrow(new AiServiceException("PrepFlow AI is temporarily busy. Please try again.", 429));
        AiController controller = new AiController(aiService);
        AiChatRequest request = new AiChatRequest();
        request.setMessage("Help me practice.");

        ResponseEntity<AiChatResponse> response = controller.chat(request, "user-1");

        assertThat(response.getStatusCode().value()).isEqualTo(429);
        assertThat(response.getBody().getMessage())
                .isEqualTo("PrepFlow AI is temporarily busy. Please try again.");
    }
}
