package com.prepflow.progression;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class XpServiceTest {
    @Test
    void awardsAProblemSolveOnlyOnceForRepeatedRequestsOnTheSameRecord() {
        User user = new User();
        UserRepository users = mock(UserRepository.class);
        XpEventRepository events = mock(XpEventRepository.class);
        when(users.findByIdForUpdate("user-1")).thenReturn(Optional.of(user));
        when(events.existsByUser_IdAndSourceTypeAndSourceId("user-1", "DSA_SOLVED", "problem-1"))
                .thenReturn(false, true);

        XpService service = new XpService(users, events);
        service.awardDsaSolve("user-1", "problem-1");
        service.awardDsaSolve("user-1", "problem-1");

        ArgumentCaptor<XpEvent> eventCaptor = ArgumentCaptor.forClass(XpEvent.class);
        verify(events).save(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getPoints()).isEqualTo(XpService.DSA_SOLVE_XP);
        assertThat(user.getXp()).isEqualTo(10);
        verify(users, times(2)).findByIdForUpdate("user-1");
    }

    @Test
    void reopeningAndCompletingTheSameTaskDoesNotAwardItsXpAgain() {
        User user = new User();
        UserRepository users = mock(UserRepository.class);
        XpEventRepository events = mock(XpEventRepository.class);
        when(users.findByIdForUpdate("user-2")).thenReturn(Optional.of(user));
        when(events.existsByUser_IdAndSourceTypeAndSourceId("user-2", "STUDY_TASK_COMPLETED", "task-1"))
                .thenReturn(false, true);

        XpService service = new XpService(users, events);
        service.awardCompletedStudyTask("user-2", "task-1");
        service.awardCompletedStudyTask("user-2", "task-1");

        ArgumentCaptor<XpEvent> eventCaptor = ArgumentCaptor.forClass(XpEvent.class);
        verify(events).save(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getPoints()).isEqualTo(XpService.COMPLETED_STUDY_TASK_XP);
        assertThat(user.getXp()).isEqualTo(2);
    }

    @Test
    void advancesLevelAtEachThousandLifetimeXp() {
        User user = new User();
        for (int award = 0; award < 99; award++) user.awardXp(10);

        assertThat(user.getXp()).isEqualTo(990);
        assertThat(user.getLevel()).isEqualTo(1);

        user.awardXp(10);

        assertThat(user.getXp()).isEqualTo(1000);
        assertThat(user.getLevel()).isEqualTo(2);
    }
}
