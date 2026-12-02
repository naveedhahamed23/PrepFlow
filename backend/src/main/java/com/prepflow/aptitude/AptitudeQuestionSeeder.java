package com.prepflow.aptitude;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.context.annotation.DependsOn;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Component
@DependsOn("aptitudeCatalogSeeder")
@Order(1)
public class AptitudeQuestionSeeder implements ApplicationRunner {
    private static final Resource QUESTION_FILE = new ClassPathResource("aptitude/questions.json");
    private static final List<String> OPTION_KEYS = List.of("A", "B", "C", "D");

    private final JsonMapper objectMapper;
    private final AptitudeCatalogTopicRepository topics;
    private final AptitudeQuestionRepository questions;

    public AptitudeQuestionSeeder(
            JsonMapper objectMapper,
            AptitudeCatalogTopicRepository topics,
            AptitudeQuestionRepository questions
    ) {
        this.objectMapper = objectMapper;
        this.topics = topics;
        this.questions = questions;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws IOException {
        List<QuestionSeed> seeds;
        try (InputStream input = QUESTION_FILE.getInputStream()) {
            seeds = objectMapper.readValue(input, new TypeReference<>() { });
        }

        Map<String, QuestionSeed> uniqueSeeds = seeds.stream()
                .collect(Collectors.toMap(
                        QuestionSeed::key,
                        Function.identity(),
                        (first, duplicate) -> {
                            throw new IllegalStateException("Duplicate aptitude question seed key: " + first.key());
                        },
                        LinkedHashMap::new
                ));
        Collection<String> keys = uniqueSeeds.keySet();
        var existingKeys = questions.findAllBySeedKeyIn(keys).stream()
                .map(AptitudeQuestion::getSeedKey)
                .collect(Collectors.toSet());

        Map<String, AptitudeCatalogTopic> topicsBySlug = topics.findAll().stream()
                .collect(Collectors.toMap(AptitudeCatalogTopic::getSlug, Function.identity()));

        List<AptitudeQuestion> newQuestions = new ArrayList<>();
        for (QuestionSeed seed : uniqueSeeds.values()) {
            validate(seed);
            if (existingKeys.contains(seed.key())) continue;

            AptitudeCatalogTopic topic = topicsBySlug.get(seed.topicSlug());
            if (topic == null) {
                throw new IllegalStateException("Question seed references missing aptitude topic: " + seed.topicSlug());
            }

            AptitudeQuestion question = new AptitudeQuestion();
            question.setSeedKey(seed.key());
            question.setTopic(topic);
            question.setDifficulty(AptitudeQuestionDifficulty.valueOf(seed.difficulty()));
            question.setQuestionText(seed.question());
            Map<String, String> options = new LinkedHashMap<>();
            for (int i = 0; i < OPTION_KEYS.size(); i++) {
                options.put(OPTION_KEYS.get(i), seed.options().get(i));
            }
            question.setOptions(options);
            question.setCorrectOption(seed.correctOption());
            question.setExplanation(seed.explanation());
            question.setMetadata(seed.metadata());
            newQuestions.add(question);
        }
        if (!newQuestions.isEmpty()) questions.saveAll(newQuestions);
    }

    private void validate(QuestionSeed seed) {
        if (seed.key() == null || seed.key().isBlank()
                || seed.topicSlug() == null || seed.topicSlug().isBlank()
                || seed.question() == null || seed.question().isBlank()
                || seed.explanation() == null || seed.explanation().isBlank()
                || seed.options() == null || seed.options().size() != 4
                || seed.options().stream().anyMatch(option -> option == null || option.isBlank())
                || !OPTION_KEYS.contains(seed.correctOption())
                || seed.difficulty() == null
                || !List.of("EASY", "MEDIUM", "HARD").contains(seed.difficulty())) {
            throw new IllegalStateException("Invalid aptitude question seed: " + seed.key());
        }
    }

    private record QuestionSeed(
            String key,
            String topicSlug,
            String difficulty,
            String question,
            List<String> options,
            String correctOption,
            String explanation,
            Map<String, Object> metadata
    ) { }
}
