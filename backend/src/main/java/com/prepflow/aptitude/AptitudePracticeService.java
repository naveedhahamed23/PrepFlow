package com.prepflow.aptitude;

import com.prepflow.common.ResourceConflictException;
import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AptitudePracticeService {
    private static final List<AptitudeAttemptStatus> COMPLETED_STATUSES =
            List.of(AptitudeAttemptStatus.SUBMITTED, AptitudeAttemptStatus.EXPIRED);
    private static final List<Integer> SUPPORTED_DURATIONS = List.of(5, 10, 15, 20, 30);
    private static final int MAX_QUESTIONS_PER_ATTEMPT = 50;

    private final AptitudeCatalogTopicRepository topics;
    private final AptitudeQuestionRepository questions;
    private final AptitudeTestAttemptRepository attempts;
    private final AptitudeAttemptQuestionRepository attemptQuestions;
    private final UserRepository users;

    public AptitudePracticeService(
            AptitudeCatalogTopicRepository topics,
            AptitudeQuestionRepository questions,
            AptitudeTestAttemptRepository attempts,
            AptitudeAttemptQuestionRepository attemptQuestions,
            UserRepository users
    ) {
        this.topics = topics;
        this.questions = questions;
        this.attempts = attempts;
        this.attemptQuestions = attemptQuestions;
        this.users = users;
    }

    @Transactional
    public PracticeOverview overview(String topicId, String userId) {
        expireAttempts(attempts.findAllByUser_IdAndTopic_IdAndStatusOrderByExpiresAtAsc(
                userId, topicId, AptitudeAttemptStatus.IN_PROGRESS));
        AptitudeCatalogTopic topic = findTopic(topicId);
        Map<String, Long> difficultyCounts = new LinkedHashMap<>();
        long available = 0;
        for (AptitudeQuestionDifficulty difficulty : AptitudeQuestionDifficulty.values()) {
            long count = questions.countByTopic_IdAndDifficulty(topicId, difficulty);
            difficultyCounts.put(difficulty.name(), count);
            available += count;
        }

        List<AptitudeTestAttempt> completed = attempts.findAllByUser_IdAndTopic_IdAndStatusInOrderBySubmittedAtDesc(
                userId, topicId, COMPLETED_STATUSES);
        List<AptitudeAttemptQuestion> answeredQuestions = completed.stream()
                .flatMap(attempt -> attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc(attempt.getId()).stream())
                .filter(row -> row.getSelectedOption() != null)
                .toList();
        long correct = answeredQuestions.stream()
                .filter(row -> row.getSelectedOption().equals(row.getQuestion().getCorrectOption()))
                .count();
        Integer accuracy = answeredQuestions.isEmpty()
                ? null
                : (int) Math.round(correct * 100.0 / answeredQuestions.size());
        List<PerformancePoint> trend = completed.stream()
                .sorted(Comparator.comparing(AptitudeTestAttempt::getSubmittedAt))
                .map(attempt -> new PerformancePoint(
                        attempt.getSubmittedAt(),
                        attempt.getAccuracy(),
                        attempt.getQuestionCount()
                ))
                .toList();
        Instant lastPracticed = completed.stream()
                .map(AptitudeTestAttempt::getSubmittedAt)
                .filter(value -> value != null)
                .max(Instant::compareTo)
                .orElse(null);
        String activeAttemptId = attempts.findFirstByUser_IdAndTopic_IdAndStatusOrderByStartedAtDesc(
                        userId, topicId, AptitudeAttemptStatus.IN_PROGRESS)
                .map(AptitudeTestAttempt::getId)
                .orElse(null);

        return new PracticeOverview(
                AptitudeCatalogTopicResponse.from(
                        topic, available, difficultyCounts, answeredQuestions.size(),
                        completed.size(), accuracy, lastPracticed),
                available,
                difficultyCounts,
                answeredQuestions.size(),
                completed.size(),
                accuracy,
                lastPracticed,
                activeAttemptId,
                trend,
                SUPPORTED_DURATIONS
        );
    }

    @Transactional
    public AttemptSession createAttempt(String userId, String topicId, CreateAttemptRequest request) {
        lockUser(userId);
        AptitudeCatalogTopic topic = findTopic(topicId);
        if (request == null || request.difficulty() == null) {
            throw new IllegalArgumentException("Choose a test difficulty.");
        }
        if (request.questionCount() < 1 || request.questionCount() > MAX_QUESTIONS_PER_ATTEMPT) {
            throw new IllegalArgumentException("Choose between 1 and 50 questions.");
        }
        if (!SUPPORTED_DURATIONS.contains(request.durationMinutes())) {
            throw new IllegalArgumentException("Choose a supported test duration.");
        }

        List<AptitudeQuestion> eligible = questions.findAllByTopic_Id(topicId).stream()
                .filter(question -> request.difficulty() == AptitudeTestDifficulty.MIXED
                        || question.getDifficulty().name().equals(request.difficulty().name()))
                .collect(Collectors.toCollection(ArrayList::new));
        if (eligible.size() < request.questionCount()) {
            throw new ResourceConflictException(
                    "This topic has " + eligible.size() + " questions available for the selected difficulty.");
        }

        Collections.shuffle(eligible);
        Set<String> usedSets = attempts.findUsedQuestionSets(
                userId, topicId, request.difficulty(), request.questionCount());
        List<AptitudeQuestion> selected = new ArrayList<>();
        if (!findUnusedCombination(eligible, 0, request.questionCount(), usedSets, selected)) {
            throw new ResourceConflictException("You have completed every available question set for this configuration.");
        }
        Collections.shuffle(selected);

        Instant startedAt = Instant.now();
        AptitudeTestAttempt attempt = new AptitudeTestAttempt();
        attempt.setUser(users.getReferenceById(userId));
        attempt.setTopic(topic);
        attempt.setRequestedDifficulty(request.difficulty());
        attempt.setQuestionCount(selected.size());
        attempt.setDurationMinutes(request.durationMinutes());
        attempt.setQuestionSetKey(questionSetKey(selected));
        attempt.setStartedAt(startedAt);
        attempt.setExpiresAt(startedAt.plus(Duration.ofMinutes(request.durationMinutes())));
        attempts.save(attempt);

        List<AptitudeAttemptQuestion> rows = new ArrayList<>();
        for (int i = 0; i < selected.size(); i++) {
            AptitudeAttemptQuestion row = new AptitudeAttemptQuestion();
            row.setAttempt(attempt);
            row.setQuestion(selected.get(i));
            row.setQuestionOrder(i);
            rows.add(row);
        }
        attemptQuestions.saveAll(rows);
        return session(attempt, rows);
    }

    @Transactional
    public AttemptSession getAttempt(String userId, String attemptId) {
        AptitudeTestAttempt attempt = findAttempt(userId, attemptId);
        expireIfNeeded(attempt);
        return session(attempt, attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc(attemptId));
    }

    @Transactional
    public AttemptSession saveAnswer(String userId, String attemptId, String questionId, AnswerRequest request) {
        lockUser(userId);
        AptitudeTestAttempt attempt = findAttempt(userId, attemptId);
        expireIfNeeded(attempt);
        List<AptitudeAttemptQuestion> rows = attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc(attemptId);
        if (attempt.getStatus() != AptitudeAttemptStatus.IN_PROGRESS) {
            return session(attempt, rows);
        }

        AptitudeAttemptQuestion row = rows.stream()
                .filter(item -> item.getQuestion().getId().equals(questionId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Question is not part of this test attempt."));
        if (request == null) {
            throw new IllegalArgumentException("An answer selection is required.");
        }
        String option = request.selectedOption();
        if (option != null && !row.getQuestion().getOptions().containsKey(option)) {
            throw new IllegalArgumentException("Choose one of the available answer options.");
        }
        row.setSelectedOption(option);
        row.setAnsweredAt(option == null ? null : Instant.now());
        attemptQuestions.save(row);
        return session(attempt, rows);
    }

    @Transactional
    public AttemptResult submit(String userId, String attemptId) {
        lockUser(userId);
        AptitudeTestAttempt attempt = findAttempt(userId, attemptId);
        if (attempt.getStatus() == AptitudeAttemptStatus.IN_PROGRESS) {
            Instant submittedAt = Instant.now();
            finalizeAttempt(attempt, submittedAt.isBefore(attempt.getExpiresAt())
                    ? submittedAt
                    : attempt.getExpiresAt());
        }
        return result(attempt, attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc(attemptId));
    }

    @Transactional
    public AttemptResult getResult(String userId, String attemptId) {
        AptitudeTestAttempt attempt = findAttempt(userId, attemptId);
        expireIfNeeded(attempt);
        if (attempt.getStatus() == AptitudeAttemptStatus.IN_PROGRESS) {
            throw new ResourceConflictException("Submit the test before viewing its results.");
        }
        return result(attempt, attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc(attemptId));
    }

    @Transactional
    public List<RecentAttempt> history(String userId) {
        refreshExpiredAttempts(userId);
        return attempts.findAllByUser_IdAndStatusInOrderBySubmittedAtDesc(userId, COMPLETED_STATUSES).stream()
                .limit(30)
                .map(this::recentAttempt)
                .toList();
    }

    @Transactional
    public Summary summary(String userId) {
        refreshExpiredAttempts(userId);
        List<AptitudeTestAttempt> completed = attempts.findAllByUser_IdAndStatusInOrderBySubmittedAtDesc(
                userId, COMPLETED_STATUSES);
        List<AptitudeAttemptQuestion> rows = attemptQuestions.findAllByAttempt_User_IdAndAttempt_StatusIn(
                userId, COMPLETED_STATUSES);
        long questionsAttempted = rows.stream().filter(row -> row.getSelectedOption() != null).count();
        Integer averageAccuracy = completed.isEmpty()
                ? null
                : (int) Math.round(completed.stream().mapToInt(AptitudeTestAttempt::getAccuracy).average().orElse(0));
        int elapsedSeconds = completed.stream().mapToInt(AptitudeTestAttempt::getElapsedSeconds).sum();
        return new Summary(completed.size(), averageAccuracy, questionsAttempted, elapsedSeconds / 60);
    }

    @Transactional
    public Analytics analytics(String userId) {
        refreshExpiredAttempts(userId);
        List<AptitudeTestAttempt> completed = attempts.findAllByUser_IdAndStatusInOrderBySubmittedAtDesc(
                userId, COMPLETED_STATUSES);
        List<AptitudeAttemptQuestion> rows = attemptQuestions.findAllByAttempt_User_IdAndAttempt_StatusIn(
                userId, COMPLETED_STATUSES);
        Map<String, Aggregate> categories = new LinkedHashMap<>();
        Map<String, Aggregate> topicStats = new LinkedHashMap<>();
        Map<String, Aggregate> difficulties = new LinkedHashMap<>();
        for (AptitudeAttemptQuestion row : rows) {
            if (row.getSelectedOption() == null) continue;
            AptitudeTestAttempt attempt = row.getAttempt();
            boolean correct = row.getSelectedOption().equals(row.getQuestion().getCorrectOption());
            add(categories, attempt.getTopic().getCategory().getName(), correct);
            add(topicStats, attempt.getTopic().getName(), correct);
            add(difficulties, row.getQuestion().getDifficulty().name(), correct);
        }

        List<PerformancePoint> trend = completed.stream()
                .sorted(Comparator.comparing(AptitudeTestAttempt::getSubmittedAt))
                .map(attempt -> new PerformancePoint(
                        attempt.getSubmittedAt(), attempt.getAccuracy(), attempt.getQuestionCount()))
                .toList();
        return new Analytics(
                summary(userId),
                aggregatePoints(categories),
                aggregatePoints(topicStats),
                aggregatePoints(difficulties),
                trend,
                history(userId)
        );
    }

    private void add(Map<String, Aggregate> values, String name, boolean correct) {
        Aggregate aggregate = values.computeIfAbsent(name, ignored -> new Aggregate());
        aggregate.attempted++;
        if (correct) aggregate.correct++;
    }

    private List<AggregatePoint> aggregatePoints(Map<String, Aggregate> values) {
        return values.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> new AggregatePoint(
                        entry.getKey(),
                        entry.getValue().attempted,
                        entry.getValue().correct,
                        (int) Math.round(entry.getValue().correct * 100.0 / entry.getValue().attempted)
                ))
                .toList();
    }

    private RecentAttempt recentAttempt(AptitudeTestAttempt attempt) {
        return new RecentAttempt(
                attempt.getId(),
                attempt.getTopic().getName(),
                attempt.getTopic().getCategory().getName(),
                attempt.getRequestedDifficulty().name(),
                attempt.getStatus().name(),
                attempt.getQuestionCount(),
                attempt.getCorrectAnswers(),
                attempt.getAccuracy(),
                attempt.getStartedAt(),
                attempt.getSubmittedAt(),
                attempt.getElapsedSeconds()
        );
    }

    private boolean findUnusedCombination(
            List<AptitudeQuestion> candidates,
            int start,
            int remaining,
            Set<String> usedSets,
            List<AptitudeQuestion> selected
    ) {
        if (remaining == 0) return !usedSets.contains(questionSetKey(selected));
        for (int index = start; index <= candidates.size() - remaining; index++) {
            selected.add(candidates.get(index));
            if (findUnusedCombination(candidates, index + 1, remaining - 1, usedSets, selected)) return true;
            selected.remove(selected.size() - 1);
        }
        return false;
    }

    private String questionSetKey(Collection<AptitudeQuestion> selected) {
        return selected.stream()
                .map(AptitudeQuestion::getId)
                .sorted()
                .collect(Collectors.joining(","));
    }

    private void expireIfNeeded(AptitudeTestAttempt attempt) {
        if (attempt.getStatus() == AptitudeAttemptStatus.IN_PROGRESS
                && !Instant.now().isBefore(attempt.getExpiresAt())) {
            finalizeAttempt(attempt, attempt.getExpiresAt());
        }
    }

    @Transactional
    public void refreshExpiredAttempts(String userId) {
        expireAttempts(attempts.findAllByUser_IdAndStatusOrderByExpiresAtAsc(
                userId, AptitudeAttemptStatus.IN_PROGRESS));
    }

    private void expireAttempts(List<AptitudeTestAttempt> activeAttempts) {
        Instant now = Instant.now();
        activeAttempts.stream()
                .filter(attempt -> !now.isBefore(attempt.getExpiresAt()))
                .forEach(attempt -> finalizeAttempt(attempt, attempt.getExpiresAt()));
    }

    private void finalizeAttempt(AptitudeTestAttempt attempt, Instant submittedAt) {
        List<AptitudeAttemptQuestion> rows = attemptQuestions.findAllByAttempt_IdOrderByQuestionOrderAsc(attempt.getId());
        int answered = 0;
        int correct = 0;
        for (AptitudeAttemptQuestion row : rows) {
            if (row.getSelectedOption() == null) continue;
            answered++;
            if (row.getSelectedOption().equals(row.getQuestion().getCorrectOption())) correct++;
        }
        attempt.setCorrectAnswers(correct);
        attempt.setIncorrectAnswers(answered - correct);
        attempt.setUnansweredQuestions(attempt.getQuestionCount() - answered);
        attempt.setAccuracy((int) Math.round(correct * 100.0 / attempt.getQuestionCount()));
        attempt.setElapsedSeconds((int) Math.max(0,
                Duration.between(attempt.getStartedAt(), submittedAt).toSeconds()));
        attempt.setSubmittedAt(submittedAt);
        attempt.setStatus(submittedAt.isBefore(attempt.getExpiresAt())
                ? AptitudeAttemptStatus.SUBMITTED
                : AptitudeAttemptStatus.EXPIRED);
        attempts.save(attempt);
    }

    private AttemptResult result(AptitudeTestAttempt attempt, List<AptitudeAttemptQuestion> rows) {
        List<ReviewQuestion> review = rows.stream()
                .map(row -> new ReviewQuestion(
                        row.getQuestion().getId(),
                        row.getQuestionOrder(),
                        row.getQuestion().getQuestionText(),
                        sortedOptions(row.getQuestion().getOptions()),
                        row.getSelectedOption(),
                        row.getQuestion().getCorrectOption(),
                        row.getQuestion().getExplanation(),
                        row.getSelectedOption() != null
                                && row.getSelectedOption().equals(row.getQuestion().getCorrectOption())
                ))
                .toList();
        return new AttemptResult(
                attempt.getId(),
                attempt.getStatus().name(),
                attempt.getTopic().getName(),
                attempt.getRequestedDifficulty().name(),
                attempt.getQuestionCount(),
                attempt.getCorrectAnswers(),
                attempt.getIncorrectAnswers(),
                attempt.getUnansweredQuestions(),
                attempt.getAccuracy(),
                attempt.getElapsedSeconds(),
                attempt.getStartedAt(),
                attempt.getSubmittedAt(),
                review
        );
    }

    private AttemptSession session(AptitudeTestAttempt attempt, List<AptitudeAttemptQuestion> rows) {
        List<SessionQuestion> sessionQuestions = rows.stream()
                .map(row -> new SessionQuestion(
                        row.getQuestion().getId(),
                        row.getQuestionOrder(),
                        row.getQuestion().getQuestionText(),
                        sortedOptions(row.getQuestion().getOptions()),
                        row.getSelectedOption()
                ))
                .toList();
        return new AttemptSession(
                attempt.getId(),
                attempt.getStatus().name(),
                attempt.getTopic().getName(),
                attempt.getRequestedDifficulty().name(),
                attempt.getQuestionCount(),
                attempt.getDurationMinutes(),
                attempt.getStartedAt(),
                attempt.getExpiresAt(),
                sessionQuestions
        );
    }

    private Map<String, String> sortedOptions(Map<String, String> options) {
        return new TreeMap<>(options);
    }

    private AptitudeCatalogTopic findTopic(String topicId) {
        return topics.findById(topicId)
                .orElseThrow(() -> new ResourceNotFoundException("Aptitude topic not found."));
    }

    private AptitudeTestAttempt findAttempt(String userId, String attemptId) {
        return attempts.findByIdAndUser_Id(attemptId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Aptitude test attempt not found."));
    }

    private void lockUser(String userId) {
        User user = users.findByIdForUpdate(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student account not found."));
    }

    private static final class Aggregate {
        private int attempted;
        private int correct;
    }

    public record CreateAttemptRequest(AptitudeTestDifficulty difficulty, int questionCount, int durationMinutes) { }
    public record AnswerRequest(String selectedOption) { }
    public record PracticeOverview(
            AptitudeCatalogTopicResponse topic,
            long availableQuestions,
            Map<String, Long> difficultyCounts,
            long questionsAttempted,
            long testsCompleted,
            Integer accuracy,
            Instant lastPracticed,
            String activeAttemptId,
            List<PerformancePoint> trend,
            List<Integer> supportedDurations
    ) { }
    public record SessionQuestion(
            String id,
            int order,
            String question,
            Map<String, String> options,
            String selectedOption
    ) { }
    public record AttemptSession(
            String id,
            String status,
            String topic,
            String difficulty,
            int questionCount,
            int durationMinutes,
            Instant startedAt,
            Instant expiresAt,
            List<SessionQuestion> questions
    ) { }
    public record ReviewQuestion(
            String id,
            int order,
            String question,
            Map<String, String> options,
            String selectedOption,
            String correctOption,
            String explanation,
            boolean correct
    ) { }
    public record AttemptResult(
            String id,
            String status,
            String topic,
            String difficulty,
            int totalQuestions,
            int correctAnswers,
            int incorrectAnswers,
            int unansweredQuestions,
            int accuracy,
            int elapsedSeconds,
            Instant startedAt,
            Instant submittedAt,
            List<ReviewQuestion> questions
    ) { }
    public record Summary(int testsCompleted, Integer averageAccuracy, long questionsAttempted, int studyMinutes) { }
    public record RecentAttempt(
            String id,
            String topic,
            String category,
            String difficulty,
            String status,
            int totalQuestions,
            int correctAnswers,
            int accuracy,
            Instant startedAt,
            Instant submittedAt,
            int elapsedSeconds
    ) { }
    public record AggregatePoint(String name, int questionsAttempted, int correctAnswers, int accuracy) { }
    public record PerformancePoint(Instant date, int accuracy, int totalQuestions) { }
    public record Analytics(
            Summary summary,
            List<AggregatePoint> categories,
            List<AggregatePoint> topics,
            List<AggregatePoint> difficulties,
            List<PerformancePoint> improvement,
            List<RecentAttempt> recentAttempts
    ) { }
}
