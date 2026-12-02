package com.prepflow.aptitude;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.lang.reflect.Field;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AptitudePracticeServiceTest {

    @Test
    void createsUniqueSessionWithoutSerializingAnswerKeyOrExplanation() throws Exception {
        TestContext context = new TestContext();
        AptitudeQuestion first = question(UUID.randomUUID().toString(), "A");
        AptitudeQuestion second = question(UUID.randomUUID().toString(), "B");
        AptitudeQuestion third = question(UUID.randomUUID().toString(), "C");
        context.prepareTopic("topic-1");
        when(context.questions.findAllByTopic_Id("topic-1")).thenReturn(List.of(first, second, third));
        when(context.attempts.findUsedQuestionSets(
                "student-1", "topic-1", AptitudeTestDifficulty.MEDIUM, 2
        )).thenReturn(Set.of(sortedKey(first, second)));

        AptitudePracticeService.AttemptSession session = context.service.createAttempt(
                "student-1",
                "topic-1",
                new AptitudePracticeService.CreateAttemptRequest(AptitudeTestDifficulty.MEDIUM, 2, 5)
        );
        String response = new ObjectMapper().findAndRegisterModules().writeValueAsString(session);

        assertThat(session.questions()).hasSize(2);
        Set<String> selectedIds = session.questions().stream()
                .map(AptitudePracticeService.SessionQuestion::id)
                .collect(Collectors.toSet());
        assertThat(selectedIds).isNotEqualTo(Set.of(first.getId(), second.getId()));
        assertThat(java.util.Arrays.stream(session.questions().getFirst().getClass().getRecordComponents())
                .map(java.lang.reflect.RecordComponent::getName))
                .doesNotContain("correctOption", "explanation");
        assertThat(response).doesNotContain("correctOption", "explanation");
        verify(context.attemptQuestions).saveAll(any());
    }

    @Test
    void scoresPersistedAnswersOnTheServerAndSubmissionIsIdempotent() throws Exception {
        TestContext context = new TestContext();
        AptitudeCatalogTopic topic = topic("topic-1");
        setId(topic, "topic-1");
        topic.setName("Percentages");
        AptitudeTestAttempt attempt = new AptitudeTestAttempt();
        setId(attempt, "attempt-1");
        attempt.setTopic(topic);
        attempt.setQuestionCount(3);
        attempt.setRequestedDifficulty(AptitudeTestDifficulty.MIXED);
        attempt.setStartedAt(Instant.now().minusSeconds(30));
        attempt.setExpiresAt(Instant.now().plusSeconds(270));
        attempt.setStatus(AptitudeAttemptStatus.IN_PROGRESS);

        AptitudeAttemptQuestion correct = row(attempt, question("q1", "A"), 0, "A");
        AptitudeAttemptQuestion incorrect = row(attempt, question("q2", "B"), 1, "A");
        AptitudeAttemptQuestion unanswered = row(attempt, question("q3", "C"), 2, null);
        when(context.users.findByIdForUpdate("student-1")).thenReturn(Optional.of(new User()));
        when(context.attempts.findByIdAndUser_Id("attempt-1", "student-1")).thenReturn(Optional.of(attempt));
        when(context.attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc("attempt-1"))
                .thenReturn(List.of(correct, incorrect, unanswered));
        when(context.attempts.save(attempt)).thenReturn(attempt);

        AptitudePracticeService.AttemptResult result = context.service.submit("student-1", "attempt-1");

        assertThat(result.correctAnswers()).isEqualTo(1);
        assertThat(result.incorrectAnswers()).isEqualTo(1);
        assertThat(result.unansweredQuestions()).isEqualTo(1);
        assertThat(result.accuracy()).isEqualTo(33);
        assertThat(result.status()).isEqualTo("SUBMITTED");
        verify(context.attempts).save(attempt);

        context.service.submit("student-1", "attempt-1");
        verify(context.attempts).save(attempt);
    }

    @Test
    void doesNotAllowOneStudentToReadAnotherStudentsAttempt() {
        TestContext context = new TestContext();
        when(context.attempts.findByIdAndUser_Id("attempt-1", "student-2")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> context.service.getResult("student-2", "attempt-1"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Aptitude test attempt not found.");
        verify(context.attemptQuestions, never()).findAllByAttempt_IdOrderByQuestionOrderAsc("attempt-1");
    }

    @Test
    void summaryFinalizesExpiredAttemptsBeforeCalculatingHistory() throws Exception {
        TestContext context = new TestContext();
        AptitudeTestAttempt attempt = new AptitudeTestAttempt();
        setId(attempt, "expired-attempt");
        attempt.setQuestionCount(1);
        attempt.setStartedAt(Instant.now().minusSeconds(600));
        attempt.setExpiresAt(Instant.now().minusSeconds(300));
        attempt.setStatus(AptitudeAttemptStatus.IN_PROGRESS);
        AptitudeAttemptQuestion answer = row(attempt, question("expired-question", "A"), 0, "A");
        when(context.attempts.findAllByUser_IdAndStatusOrderByExpiresAtAsc(
                "student-1", AptitudeAttemptStatus.IN_PROGRESS
        )).thenReturn(List.of(attempt));
        when(context.attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc("expired-attempt"))
                .thenReturn(List.of(answer));
        when(context.attempts.findAllByUser_IdAndStatusInOrderBySubmittedAtDesc(
                "student-1", List.of(AptitudeAttemptStatus.SUBMITTED, AptitudeAttemptStatus.EXPIRED)
        )).thenReturn(List.of(attempt));
        when(context.attemptQuestions.findAllByAttempt_User_IdAndAttempt_StatusIn(
                "student-1", List.of(AptitudeAttemptStatus.SUBMITTED, AptitudeAttemptStatus.EXPIRED)
        )).thenReturn(List.of(answer));
        when(context.attempts.save(attempt)).thenReturn(attempt);

        AptitudePracticeService.Summary summary = context.service.summary("student-1");

        assertThat(attempt.getStatus()).isEqualTo(AptitudeAttemptStatus.EXPIRED);
        assertThat(attempt.getCorrectAnswers()).isEqualTo(1);
        assertThat(summary.testsCompleted()).isEqualTo(1);
        assertThat(summary.questionsAttempted()).isEqualTo(1);
        verify(context.attempts).save(attempt);
    }

    private static AptitudeAttemptQuestion row(
            AptitudeTestAttempt attempt,
            AptitudeQuestion question,
            int order,
            String selectedOption
    ) throws Exception {
        AptitudeAttemptQuestion row = new AptitudeAttemptQuestion();
        setId(question, question.getSeedKey());
        question.setQuestionText("Question " + order);
        question.setOptions(Map.of("A", "A", "B", "B", "C", "C", "D", "D"));
        question.setExplanation("Reasoning");
        row.setAttempt(attempt);
        row.setQuestion(question);
        row.setQuestionOrder(order);
        row.setSelectedOption(selectedOption);
        return row;
    }

    private static AptitudeQuestion question(String id, String correctOption) throws Exception {
        AptitudeQuestion question = new AptitudeQuestion();
        setId(question, id);
        question.setSeedKey(id);
        question.setDifficulty(AptitudeQuestionDifficulty.MEDIUM);
        question.setQuestionText("Question " + id);
        question.setOptions(Map.of("A", "A", "B", "B", "C", "C", "D", "D"));
        question.setCorrectOption(correctOption);
        question.setExplanation("Reasoning");
        return question;
    }

    private static AptitudeCatalogTopic topic(String id) {
        AptitudeCategory category = new AptitudeCategory();
        category.setName("Quantitative Aptitude");
        AptitudeCatalogTopic topic = new AptitudeCatalogTopic();
        topic.setCategory(category);
        topic.setName("Percentages");
        return topic;
    }

    private static String sortedKey(AptitudeQuestion... questions) {
        return java.util.Arrays.stream(questions)
                .map(AptitudeQuestion::getId)
                .sorted()
                .collect(java.util.stream.Collectors.joining(","));
    }

    private static void setId(Object entity, String id) throws Exception {
        Field idField = entity.getClass().getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(entity, id);
    }

    private static final class TestContext {
        private final AptitudeCatalogTopicRepository topics = mock(AptitudeCatalogTopicRepository.class);
        private final AptitudeQuestionRepository questions = mock(AptitudeQuestionRepository.class);
        private final AptitudeTestAttemptRepository attempts = mock(AptitudeTestAttemptRepository.class);
        private final AptitudeAttemptQuestionRepository attemptQuestions = mock(AptitudeAttemptQuestionRepository.class);
        private final UserRepository users = mock(UserRepository.class);
        private final AptitudePracticeService service =
                new AptitudePracticeService(topics, questions, attempts, attemptQuestions, users);

        private void prepareTopic(String id) throws Exception {
            AptitudeCatalogTopic topic = topic(id);
            setId(topic, id);
            setId(topic.getCategory(), UUID.randomUUID().toString());
            when(topics.findById(id)).thenReturn(Optional.of(topic));
            when(users.findByIdForUpdate("student-1")).thenReturn(Optional.of(new User()));
            when(attempts.findUsedQuestionSets(
                    "student-1", id, AptitudeTestDifficulty.MEDIUM, 2
            )).thenReturn(Set.of());
        }
    }
}
