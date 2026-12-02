package com.prepflow.interview;

import com.prepflow.security.jwt.JwtService;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class InterviewAuthenticationIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UserRepository users;
    @Autowired private InterviewSessionRepository sessions;

    @Test
    void requiresJwtAndKeepsSavedInterviewSessionsOwnerScoped() throws Exception {
        mockMvc.perform(get("/api/interviews/history"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/interviews/history")
                        .header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized());

        User owner = saveUser("owner");
        User other = saveUser("other");
        InterviewSession session = new InterviewSession();
        session.setOwner(owner);
        session.setType("technical");
        session.setTopic("dsa");
        session.setDifficulty("adaptive");
        session.setDurationMinutes(30);
        session.setMode("text");
        session.setLanguage("en-US");
        session.setStatus(InterviewSessionStatus.ACTIVE);
        session.setTranscriptJson("""
                [{"id":"opening","role":"assistant","text":"How do you approach this problem?","createdAt":"2026-01-01T00:00:00Z","shouldFinish":false}]
                """);
        session = sessions.saveAndFlush(session);

        mockMvc.perform(get("/api/interviews/" + session.getId())
                        .header("Authorization", "Bearer " + jwtService.generateToken(owner.getId(), owner.getEmail()))
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transcript[0].text").value("How do you approach this problem?"));

        mockMvc.perform(get("/api/interviews/" + session.getId())
                        .header("Authorization", "Bearer " + jwtService.generateToken(other.getId(), other.getEmail())))
                .andExpect(status().isNotFound());
    }

    private User saveUser(String label) {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        User user = new User();
        user.setName("Interview auth " + label);
        user.setUsername("interview" + suffix);
        user.setEmail("interview-" + label + "-" + suffix + "@example.test");
        user.setPassword("not-a-real-password");
        return users.saveAndFlush(user);
    }
}
