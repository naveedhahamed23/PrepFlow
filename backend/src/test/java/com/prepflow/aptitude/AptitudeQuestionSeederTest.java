package com.prepflow.aptitude;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.core.io.ClassPathResource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AptitudeQuestionSeederTest {

    @Test
    void questionBankCoversAllCatalogTopicsWithFourValidOptions() throws IOException {
        JsonNode bank = questionBank();

        assertThat(bank.size()).isEqualTo(104);
        assertThat(distinctTopicSlugs(bank)).hasSize(46);
        for (JsonNode seed : bank) {
            assertThat(seed.get("options").size()).isEqualTo(4);
            int correctIndex = seed.path("correctOption").asText().charAt(0) - 'A';
            assertThat(seed.path("options").get(correctIndex).asText()).isNotBlank();
        }
    }

    @Test
    void rerunningTheSeedDoesNotInsertExistingQuestionKeysAgain() throws Exception {
        tools.jackson.databind.json.JsonMapper mapper = new tools.jackson.databind.json.JsonMapper();
        JsonNode bank = questionBank();
        List<AptitudeQuestion> existing = new ArrayList<>();
        for (JsonNode seed : bank) {
            AptitudeQuestion question = new AptitudeQuestion();
            question.setSeedKey(seed.get("key").asText());
            existing.add(question);
        }
        AptitudeQuestionRepository questions = mock(AptitudeQuestionRepository.class);
        AptitudeCatalogTopicRepository topics = mock(AptitudeCatalogTopicRepository.class);
        when(questions.findAllBySeedKeyIn(anyCollection())).thenReturn(existing);
        when(topics.findAll()).thenReturn(List.of());

        new AptitudeQuestionSeeder(mapper, topics, questions).run(mock(ApplicationArguments.class));

        verify(questions, never()).saveAll(any());
    }

    @Test
    void firstSeedRunInsertsEveryStructuredQuestion() throws Exception {
        tools.jackson.databind.json.JsonMapper mapper = new tools.jackson.databind.json.JsonMapper();
        AptitudeQuestionRepository questions = mock(AptitudeQuestionRepository.class);
        AptitudeCatalogTopicRepository topics = mock(AptitudeCatalogTopicRepository.class);
        List<AptitudeCatalogTopic> catalogTopics = distinctTopicSlugs(questionBank()).stream()
                .map(slug -> {
                    AptitudeCatalogTopic topic = new AptitudeCatalogTopic();
                    topic.setSlug(slug);
                    return topic;
                })
                .toList();
        when(questions.findAllBySeedKeyIn(anyCollection())).thenReturn(List.of());
        when(topics.findAll()).thenReturn(catalogTopics);
        AtomicInteger insertedCount = new AtomicInteger();
        when(questions.saveAll(any())).thenAnswer(invocation -> {
            Iterable<AptitudeQuestion> inserted = invocation.getArgument(0);
            int count = 0;
            for (AptitudeQuestion ignored : inserted) count++;
            insertedCount.set(count);
            return inserted;
        });

        new AptitudeQuestionSeeder(mapper, topics, questions).run(mock(ApplicationArguments.class));

        verify(questions).saveAll(any());
        assertThat(insertedCount).hasValue(104);
    }

    private JsonNode questionBank() throws IOException {
        try (InputStream input = new ClassPathResource("aptitude/questions.json").getInputStream()) {
            return new ObjectMapper().readTree(input);
        }
    }

    private Set<String> distinctTopicSlugs(JsonNode bank) {
        List<String> slugs = new ArrayList<>();
        bank.forEach(seed -> slugs.add(seed.get("topicSlug").asText()));
        return slugs.stream().collect(Collectors.toSet());
    }
}
