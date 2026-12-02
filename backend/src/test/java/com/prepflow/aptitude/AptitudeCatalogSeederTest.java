package com.prepflow.aptitude;

import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import org.mockito.ArgumentCaptor;

class AptitudeCatalogSeederTest {

    @Test
    void seedsFourCategoriesAndFortySixOrderedTopicsIntoAnEmptyCatalog() {
        AptitudeCategoryRepository categories = mock(AptitudeCategoryRepository.class);
        AptitudeCatalogTopicRepository topics = mock(AptitudeCatalogTopicRepository.class);
        when(categories.count()).thenReturn(0L);
        when(categories.save(any(AptitudeCategory.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(topics.save(any(AptitudeCatalogTopic.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        new AptitudeCatalogSeeder(categories, topics).run(mock(ApplicationArguments.class));

        ArgumentCaptor<AptitudeCategory> categoryCaptor = ArgumentCaptor.forClass(AptitudeCategory.class);
        ArgumentCaptor<AptitudeCatalogTopic> topicCaptor = ArgumentCaptor.forClass(AptitudeCatalogTopic.class);
        verify(categories, times(4)).save(categoryCaptor.capture());
        verify(topics, times(46)).save(topicCaptor.capture());

        assertThat(categoryCaptor.getAllValues())
                .extracting(AptitudeCategory::getName)
                .containsExactly(
                        "Quantitative Aptitude",
                        "Logical Reasoning",
                        "Verbal Ability",
                        "Data Interpretation"
                );
        assertThat(categoryCaptor.getAllValues())
                .extracting(AptitudeCategory::getSortOrder)
                .containsExactly(0, 1, 2, 3);
        assertThat(topicCaptor.getAllValues())
                .extracting(AptitudeCatalogTopic::getName)
                .contains("Number System", "Probability", "Data Sufficiency", "Vocabulary", "Mixed Graphs");
        Map<String, Long> topicCounts = topicCaptor.getAllValues().stream()
                .collect(Collectors.groupingBy(
                        topic -> topic.getCategory().getName(),
                        Collectors.counting()
                ));
        assertThat(topicCounts)
                .containsEntry("Quantitative Aptitude", 18L)
                .containsEntry("Logical Reasoning", 12L)
                .containsEntry("Verbal Ability", 10L)
                .containsEntry("Data Interpretation", 6L);
        assertThat(topicCaptor.getAllValues())
                .allSatisfy(topic -> assertThat(topic.getCategory()).isNotNull());
    }

    @Test
    void leavesAnExistingCatalogUntouched() {
        AptitudeCategoryRepository categories = mock(AptitudeCategoryRepository.class);
        AptitudeCatalogTopicRepository topics = mock(AptitudeCatalogTopicRepository.class);
        when(categories.count()).thenReturn(4L);

        new AptitudeCatalogSeeder(categories, topics).run(mock(ApplicationArguments.class));

        verify(categories, never()).save(any(AptitudeCategory.class));
        verify(topics, never()).save(any(AptitudeCatalogTopic.class));
    }
}
