package com.prepflow.interview;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.activity.Activity;
import com.prepflow.activity.ActivityRepository;
import com.prepflow.activity.ActivityType;
import com.prepflow.ai.AiServiceException;
import com.prepflow.ai.GeminiAiService;
import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InterviewServiceTest {
    @Mock private InterviewSessionRepository sessions;
    @Mock private UserRepository users;
    @Mock private ActivityRepository activities;
    @Mock private GeminiAiService gemini;
    @Mock private GeminiSpeechService speech;
    private InterviewService service;

    @BeforeEach
    void setUp() {
        service = new InterviewService(sessions, users, activities, gemini, speech, new ObjectMapper());
        lenient().when(sessions.save(any(InterviewSession.class))).thenAnswer(invocation -> {
            InterviewSession session = invocation.getArgument(0);
            if (session.getId() == null) ReflectionTestUtils.setField(session, "id", UUID.randomUUID().toString());
            return session;
        });
    }

    @Test
    void startsAndPersistsAnAiGeneratedOpeningQuestionAndCustomSessionSettings() {
        User owner = new User();
        when(users.findById("owner-1")).thenReturn(Optional.of(owner));
        when(gemini.generate(anyString(), anyString())).thenReturn(
                "{\"text\":\"Welcome. What would you change about the API you built?\",\"shouldFinish\":false}");

        InterviewSessionResponse response = service.start("owner-1", new InterviewService.StartRequest(
                "custom", "Platform leadership", "custom", "API reliability", "adaptive", 30, "text", "en-US"));

        assertThat(response.status()).isEqualTo("active");
        assertThat(response.customType()).isEqualTo("Platform leadership");
        assertThat(response.customTopic()).isEqualTo("API reliability");
        assertThat(response.transcript()).singleElement()
                .satisfies(turn -> assertThat(turn.text()).contains("API you built"));
        ArgumentCaptor<InterviewSession> saved = ArgumentCaptor.forClass(InterviewSession.class);
        verify(sessions).save(saved.capture());
        assertThat(saved.getValue().getOwner()).isSameAs(owner);
        assertThat(saved.getValue().getTranscriptJson()).contains("API you built");
    }

    @Test
    void keepsAnAnswerWhenGeminiFailsAndRetriesWithoutDuplicatingTheTranscript() {
        InterviewSession session = activeSession();
        String requestId = UUID.randomUUID().toString();
        when(sessions.findOwnedForUpdate("session-1", "owner-1")).thenReturn(Optional.of(session));
        when(gemini.generate(anyString(), anyString()))
                .thenThrow(new AiServiceException("Gemini is temporarily unavailable."))
                .thenReturn("{\"text\":\"How did you verify the improvement?\",\"shouldFinish\":false}");

        InterviewSessionResponse first = service.answer("owner-1", "session-1",
                new InterviewService.AnswerRequest("I profiled the service and reduced database calls.", requestId));
        assertThat(first.error()).contains("temporarily unavailable");
        assertThat(first.transcript()).extracting(InterviewSessionResponse.Turn::role).contains("user");

        InterviewSessionResponse retried = service.answer("owner-1", "session-1",
                new InterviewService.AnswerRequest("I profiled the service and reduced database calls.", requestId));

        assertThat(retried.error()).isNull();
        assertThat(retried.transcript()).filteredOn(turn -> "user".equals(turn.role())).hasSize(1);
        assertThat(retried.transcript().getLast().text()).contains("verify the improvement");
        verify(gemini, times(2)).generate(anyString(), anyString());
    }

    @Test
    void repeatedSuccessfulAnswerRequestReturnsThePersistedResponse() {
        InterviewSession session = activeSession();
        session.setTranscriptJson("""
                [{"id":"q1","role":"assistant","text":"Tell me about the service.","createdAt":"2026-01-01T00:00:00Z","shouldFinish":false},
                 {"id":"a1","role":"user","text":"I built an API service.","createdAt":"2026-01-01T00:01:00Z","requestId":"e03d1f58-d28f-4efb-93d6-874adbe90280","shouldFinish":false},
                 {"id":"q2","role":"assistant","text":"How did you test it?","createdAt":"2026-01-01T00:02:00Z","shouldFinish":false}]
                """);
        when(sessions.findOwnedForUpdate("session-1", "owner-1")).thenReturn(Optional.of(session));

        InterviewSessionResponse response = service.answer("owner-1", "session-1", new InterviewService.AnswerRequest(
                "I built an API service.", "e03d1f58-d28f-4efb-93d6-874adbe90280"));

        assertThat(response.transcript()).hasSize(3);
        assertThat(response.transcript().getLast().text()).isEqualTo("How did you test it?");
        verify(gemini, never()).generate(anyString(), anyString());
    }

    @Test
    void evaluatesSavedAnswersAndRecordsTheRealScoreAsAnActivity() {
        InterviewSession session = activeSession();
        session.setTranscriptJson("""
                [{"id":"q1","role":"assistant","text":"How do you diagnose slow API responses?","createdAt":"2026-01-01T00:00:00Z","shouldFinish":false},
                 {"id":"a1","role":"user","text":"I use traces and query plans to isolate database latency.","createdAt":"2026-01-01T00:01:00Z","requestId":"e03d1f58-d28f-4efb-93d6-874adbe90280","shouldFinish":false}]
                """);
        when(sessions.findOwnedForUpdate("session-1", "owner-1")).thenReturn(Optional.of(session));
        when(gemini.generate(anyString(), anyString())).thenReturn("""
                {"overallScore":"84","summary":"Evidence-based answers.","categories":[
                 {"name":"Technical accuracy","score":86,"evidence":"Used traces and query plans."},
                 {"name":"Relevance","score":82,"evidence":"Addressed diagnosing slow responses."},
                 {"name":"Communication","score":84,"evidence":"Named the tools and diagnostic order."}],
                 "strengths":["Names concrete diagnostic tools."],"improvements":["Explain the impact of the change."],
                 "focusAreas":["Impact measurement"],"questionFeedback":[{"question":"How do you diagnose slow API responses?","answer":"I use traces and query plans.","score":84,"whatWorked":"Specific tools.","improvement":"Add an outcome.","suggestedResponse":"Describe the diagnostic steps and measured result."}]}
                """);

        InterviewSessionResponse response = service.complete("owner-1", "session-1");

        assertThat(response.status()).isEqualTo("completed");
        assertThat(response.evaluation().overallScore()).isEqualTo(84);
        assertThat(response.evaluation().categories()).hasSize(3);
        assertThat(response.evaluation().questionFeedback().getFirst().answer())
                .isEqualTo("I use traces and query plans to isolate database latency.");
        ArgumentCaptor<String> prompt = ArgumentCaptor.forClass(String.class);
        verify(gemini).generate(prompt.capture(), anyString());
        assertThat(prompt.getValue()).contains("exactly 1 objects", "Do not return empty arrays");
        ArgumentCaptor<Activity> activity = ArgumentCaptor.forClass(Activity.class);
        verify(activities).save(activity.capture());
        assertThat(activity.getValue().getType()).isEqualTo(ActivityType.MOCK_INTERVIEW_COMPLETED);
        assertThat(activity.getValue().getMetadata()).contains("\"score\":84");

        when(sessions.findByIdAndOwner_Id("session-1", "owner-1")).thenReturn(Optional.of(session));
        InterviewSessionResponse retrieved = service.get("owner-1", "session-1");
        assertThat(retrieved.evaluation()).isEqualTo(response.evaluation());
        assertThat(retrieved.evaluation().strengths()).containsExactly("Names concrete diagnostic tools.");
        assertThat(retrieved.evaluation().questionFeedback().getFirst().suggestedResponse())
                .contains("measured result");
    }

    @Test
    void doesNotCompleteOrPersistAnEvaluationWithEmptyFeedback() {
        InterviewSession session = activeSession();
        session.setTranscriptJson("""
                [{"id":"q1","role":"assistant","text":"How do you diagnose slow API responses?","createdAt":"2026-01-01T00:00:00Z","shouldFinish":false},
                 {"id":"a1","role":"user","text":"I use traces.","createdAt":"2026-01-01T00:01:00Z","requestId":"e03d1f58-d28f-4efb-93d6-874adbe90280","shouldFinish":false}]
                """);
        when(sessions.findOwnedForUpdate("session-1", "owner-1")).thenReturn(Optional.of(session));
        when(gemini.generate(anyString(), anyString())).thenReturn("""
                {"overallScore":75,"summary":"Some feedback.","categories":[],"strengths":[],"improvements":[],"focusAreas":[],"questionFeedback":[]}
                """);

        assertThatThrownBy(() -> service.complete("owner-1", "session-1"))
                .isInstanceOf(AiServiceException.class)
                .hasMessageContaining("incomplete interview feedback");

        assertThat(session.getStatus()).isEqualTo(InterviewSessionStatus.ACTIVE);
        assertThat(session.getEvaluationJson()).isNull();
        verify(sessions, never()).save(any(InterviewSession.class));
        verify(activities, never()).save(any(Activity.class));
    }

    @Test
    void repairsPreviouslyCompletedSessionsWithIncompleteSavedFeedbackWithoutDuplicatingActivity() {
        InterviewSession session = completedSession("technical", 75, "2026-01-01T00:00:00Z");
        session.setTranscriptJson("""
                [{"id":"q1","role":"assistant","text":"How do you diagnose slow API responses?","createdAt":"2026-01-01T00:00:00Z","shouldFinish":false},
                 {"id":"a1","role":"user","text":"I use traces and query plans.","createdAt":"2026-01-01T00:01:00Z","requestId":"e03d1f58-d28f-4efb-93d6-874adbe90280","shouldFinish":false}]
                """);
        when(sessions.findOwnedForUpdate("session-1", "owner-1")).thenReturn(Optional.of(session));
        when(gemini.generate(anyString(), anyString())).thenReturn("""
                {"overallScore":78,"summary":"The answer names useful diagnostic evidence.","categories":[
                  {"name":"Relevance","score":80,"evidence":"The answer addresses API response diagnosis."},
                  {"name":"Technical accuracy","score":79,"evidence":"Traces and query plans are relevant tools."},
                  {"name":"Communication","score":75,"evidence":"The answer is concise but needs a result."}],
                 "strengths":["Names traces and query plans."],"improvements":["Explain what the investigation changed."],
                 "focusAreas":["Measured outcomes"],"questionFeedback":[{"score":78,"whatWorked":"Names relevant diagnostic tools.",
                 "improvement":"Add the measured outcome.","suggestedResponse":"Describe the tools and the measured result."}]}
                """);

        InterviewSessionResponse response = service.complete("owner-1", "session-1");

        assertThat(response.status()).isEqualTo("completed");
        assertThat(response.evaluation().overallScore()).isEqualTo(78);
        assertThat(response.evaluation().questionFeedback().getFirst().question())
                .isEqualTo("How do you diagnose slow API responses?");
        assertThat(response.evaluation().questionFeedback().getFirst().answer())
                .isEqualTo("I use traces and query plans.");
        verify(activities, never()).save(any(Activity.class));
        verify(sessions).save(session);
    }

    @Test
    void transcribesOnlyForAnActiveVoiceSession() {
        InterviewSession session = activeSession();
        session.setMode("voice");
        when(sessions.findByIdAndOwner_Id("session-1", "owner-1")).thenReturn(Optional.of(session));
        when(speech.transcribe(any(byte[].class), anyString(), anyString())).thenReturn("I would inspect the query plan.");

        String transcript = service.transcribe("owner-1", "session-1", new byte[] {1, 2, 3}, "audio/wav");

        assertThat(transcript).isEqualTo("I would inspect the query plan.");
        verify(speech).transcribe(any(byte[].class), org.mockito.ArgumentMatchers.eq("audio/wav"),
                org.mockito.ArgumentMatchers.eq("en-US"));
    }

    @Test
    void rejectsTranscriptionForTextSessions() {
        InterviewSession session = activeSession();
        when(sessions.findByIdAndOwner_Id("session-1", "owner-1")).thenReturn(Optional.of(session));

        assertThatThrownBy(() -> service.transcribe("owner-1", "session-1", new byte[] {1}, "audio/wav"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("set up for text");
        verify(speech, never()).transcribe(any(byte[].class), anyString(), anyString());
    }

    @Test
    void ownerCannotReadAnotherUsersSession() {
        when(sessions.findByIdAndOwner_Id("session-1", "other-user")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.get("other-user", "session-1"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Interview session not found.");
        verify(gemini, never()).generate(anyString(), anyString());
    }

    @Test
    void rejectsUnsupportedLanguageAndInvalidDifficultyBeforeCallingGemini() {
        assertThatThrownBy(() -> service.start("owner-1", new InterviewService.StartRequest(
                "technical", null, "dsa", null, "novice", 30, "text", "en-US")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("difficulty");
        verify(gemini, never()).generate(anyString(), anyString());
    }

    @Test
    void performanceIsCalculatedFromSavedEvaluationsRatherThanMockScores() {
        InterviewSession first = completedSession("technical", 82, "2026-01-01T00:00:00Z");
        InterviewSession second = completedSession("behavioral", 64, "2026-01-02T00:00:00Z");
        when(sessions.findAllByOwner_IdOrderByUpdatedAtDesc("owner-1")).thenReturn(List.of(second, first));

        InterviewPerformanceResponse response = service.performance("owner-1");

        assertThat(response.totalInterviews()).isEqualTo(2);
        assertThat(response.averageScore()).isEqualTo(73.0);
        assertThat(response.bestScore()).isEqualTo(82);
        assertThat(response.scoreTrend()).extracting(InterviewPerformanceResponse.ScorePoint::score)
                .containsExactly(82, 64);
    }

    private InterviewSession activeSession() {
        InterviewSession session = new InterviewSession();
        ReflectionTestUtils.setField(session, "id", "session-1");
        session.setOwner(new User());
        session.setType("technical");
        session.setTopic("dsa");
        session.setDifficulty("adaptive");
        session.setDurationMinutes(30);
        session.setMode("text");
        session.setLanguage("en-US");
        session.setStatus(InterviewSessionStatus.ACTIVE);
        session.setCreatedAt(Instant.now().minusSeconds(30));
        session.setRunningSince(Instant.now().minusSeconds(30));
        session.setTranscriptJson("""
                [{"id":"q1","role":"assistant","text":"Tell me about your recent project.","createdAt":"2026-01-01T00:00:00Z","shouldFinish":false}]
                """);
        return session;
    }

    private InterviewSession completedSession(String type, int score, String completedAt) {
        InterviewSession session = activeSession();
        session.setType(type);
        session.setStatus(InterviewSessionStatus.COMPLETED);
        session.setCompletedAt(Instant.parse(completedAt));
        session.setEvaluationJson("""
                {"overallScore":%d,"focusAreas":["System design"]}
                """.formatted(score));
        return session;
    }
}
