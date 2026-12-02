package com.prepflow.aptitude;

import com.prepflow.common.ResourceNotFoundException;
import com.prepflow.user.UserRepository;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AptitudeCatalogControllerTest {

    @Test
    void missingCategoryReturnsNotFound() {
        AptitudeCategoryRepository categories = mock(AptitudeCategoryRepository.class);
        UUID categoryId = UUID.randomUUID();
        when(categories.existsById(categoryId.toString())).thenReturn(false);
        AptitudeController controller = controller(categories, mock(AptitudeCatalogTopicRepository.class));

        assertThatThrownBy(() -> controller.catalogTopics("user-1", categoryId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Aptitude category not found.");
        verify(categories).existsById(categoryId.toString());
    }

    @Test
    void missingTopicReturnsNotFound() {
        UUID topicId = UUID.randomUUID();
        AptitudePracticeService practice = mock(AptitudePracticeService.class);
        when(practice.overview(topicId.toString(), "user-1"))
                .thenThrow(new ResourceNotFoundException("Aptitude topic not found."));
        AptitudeController controller = controller(mock(AptitudeCategoryRepository.class), practice);

        assertThatThrownBy(() -> controller.catalogTopic("user-1", topicId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Aptitude topic not found.");
    }

    @Test
    void reportsZeroCompletedMetricsAndUnavailableAccuracyWithoutPracticeHistory() {
        AptitudeTopicRepository savedTopics = mock(AptitudeTopicRepository.class);
        AptitudePracticeService practice = mock(AptitudePracticeService.class);
        when(practice.summary("user-1")).thenReturn(new AptitudePracticeService.Summary(0, null, 0, 0));
        AptitudeController controller = new AptitudeController(
                savedTopics,
                mock(AptitudeCategoryRepository.class),
                mock(AptitudeCatalogTopicRepository.class),
                mock(UserRepository.class),
                mock(AptitudeTestAttemptRepository.class),
                practice
        );

        AptitudeController.SummaryResponse summary = controller.summary("user-1");

        assertThat(summary.questionsAttempted()).isZero();
        assertThat(summary.averageAccuracy()).isNull();
        assertThat(summary.testsCompleted()).isZero();
        assertThat(summary.studyMinutes()).isZero();
    }

    private AptitudeController controller(
            AptitudeCategoryRepository categories,
            AptitudeCatalogTopicRepository catalogTopics
    ) {
        return controller(categories, mock(AptitudePracticeService.class));
    }

    private AptitudeController controller(
            AptitudeCategoryRepository categories,
            AptitudePracticeService practice
    ) {
        return new AptitudeController(
                mock(AptitudeTopicRepository.class),
                categories,
                mock(AptitudeCatalogTopicRepository.class),
                mock(UserRepository.class),
                mock(AptitudeTestAttemptRepository.class),
                practice
        );
    }
}
