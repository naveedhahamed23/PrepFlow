package com.prepflow.aptitude;

import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/aptitude")
public class AptitudeController {
    private final AptitudeTopicRepository topics;
    private final AptitudeCategoryRepository categories;
    private final AptitudeCatalogTopicRepository catalogTopics;
    private final UserRepository users;
    private final AptitudeTestAttemptRepository attempts;
    private final AptitudePracticeService practice;

    public AptitudeController(
            AptitudeTopicRepository topics,
            AptitudeCategoryRepository categories,
            AptitudeCatalogTopicRepository catalogTopics,
            UserRepository users,
            AptitudeTestAttemptRepository attempts,
            AptitudePracticeService practice
    ) {
        this.topics = topics;
        this.categories = categories;
        this.catalogTopics = catalogTopics;
        this.users = users;
        this.attempts = attempts;
        this.practice = practice;
    }

    @GetMapping("/categories")
    public List<AptitudeCategoryResponse> categories(@AuthenticationPrincipal String userId) {
        practice.refreshExpiredAttempts(userId);
        return categories.findAllByOrderBySortOrderAsc().stream()
                .map(category -> AptitudeCategoryResponse.from(
                        category,
                        catalogTopics.countByCategory_Id(category.getId()),
                        attempts.countDistinctTopicsForCategory(
                                userId, category.getId(),
                                List.of(AptitudeAttemptStatus.SUBMITTED, AptitudeAttemptStatus.EXPIRED))
                ))
                .toList();
    }

    @GetMapping("/categories/{categoryId}/topics")
    @Transactional(readOnly = true)
    public List<AptitudeCatalogTopicResponse> catalogTopics(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID categoryId
    ) {
        String id = categoryId.toString();
        if (!categories.existsById(id)) {
            throw new ResourceNotFoundException("Aptitude category not found.");
        }
        return catalogTopics.findAllByCategory_IdOrderBySortOrderAsc(id).stream()
                .map(topic -> practice.overview(topic.getId(), userId).topic())
                .toList();
    }

    @GetMapping("/topics/{topicId}")
    @Transactional(readOnly = true)
    public AptitudeCatalogTopicResponse catalogTopic(
            @AuthenticationPrincipal String userId,
            @PathVariable UUID topicId
    ) {
        return practice.overview(topicId.toString(), userId).topic();
    }

    @GetMapping("/topics")
    public List<TopicResponse> topics(@AuthenticationPrincipal String userId) {
        return topics.findAllByUser_IdOrderByNameAsc(userId).stream().map(TopicResponse::from).toList();
    }

    @GetMapping("/summary")
    public SummaryResponse summary(@AuthenticationPrincipal String userId) {
        AptitudePracticeService.Summary summary = practice.summary(userId);
        return new SummaryResponse(
                summary.questionsAttempted(),
                summary.averageAccuracy(),
                summary.testsCompleted(),
                summary.studyMinutes()
        );
    }

    @PostMapping("/topics")
    @ResponseStatus(HttpStatus.CREATED)
    public TopicResponse create(@AuthenticationPrincipal String userId, @RequestBody TopicRequest request) {
        AptitudeTopic topic = new AptitudeTopic();
        topic.setUser(users.getReferenceById(userId));
        apply(topic, request);
        return TopicResponse.from(topics.save(topic));
    }

    @PutMapping("/topics/{id}")
    public TopicResponse update(@AuthenticationPrincipal String userId, @PathVariable String id, @RequestBody TopicRequest request) {
        AptitudeTopic topic = find(id, userId);
        apply(topic, request);
        return TopicResponse.from(topics.save(topic));
    }

    @DeleteMapping("/topics/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal String userId, @PathVariable String id) {
        topics.delete(find(id, userId));
    }

    private AptitudeTopic find(String id, String userId) {
        return topics.findByIdAndUser_Id(id, userId).orElseThrow(() -> new IllegalArgumentException("Aptitude topic not found."));
    }

    private void apply(AptitudeTopic topic, TopicRequest request) {
        if (request.name() != null) topic.setName(request.name());
        if (request.category() != null) topic.setCategory(request.category());
        if (request.difficulty() != null) topic.setDifficulty(request.difficulty());
        if (request.completed() != null) topic.setCompleted(Math.max(0, request.completed()));
        if (request.total() != null) topic.setTotal(Math.max(0, request.total()));
        if (request.accuracy() != null) topic.setAccuracy(Math.max(0, Math.min(100, request.accuracy())));
        if (request.icon() != null) topic.setIcon(request.icon());
    }

    public record TopicRequest(String name, String category, String difficulty, Integer completed, Integer total, Integer accuracy, String icon) {}
    public record TopicResponse(String id, String name, String category, String difficulty, int completed, int total, int accuracy, String icon) {
        static TopicResponse from(AptitudeTopic topic) {
            return new TopicResponse(topic.getId(), topic.getName(), topic.getCategory(), topic.getDifficulty(), topic.getCompleted(), topic.getTotal(), topic.getAccuracy(), topic.getIcon());
        }
    }
    public record SummaryResponse(
            long questionsAttempted,
            Integer averageAccuracy,
            Integer testsCompleted,
            Integer studyMinutes
    ) {}
}
