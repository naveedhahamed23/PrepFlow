package com.prepflow.common;

import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ApiExceptionHandlerTest {

    @Test
    void mapsMissingAptitudeResourcesToTheStandardNotFoundResponse() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getRequestURI()).thenReturn("/api/aptitude/topics/unknown");

        var response = new ApiExceptionHandler().notFound(
                new ResourceNotFoundException("Aptitude topic not found."),
                request
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().message()).isEqualTo("Aptitude topic not found.");
        assertThat(response.getBody().path()).isEqualTo("/api/aptitude/topics/unknown");
    }
}
