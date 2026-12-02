package com.prepflow.planner;

import com.prepflow.activity.Activity;
import com.prepflow.activity.ActivityRepository;
import com.prepflow.activity.ActivityType;
import com.prepflow.progression.XpService;
import com.prepflow.user.UserRepository;
import jakarta.transaction.Transactional;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class PlannerService {
    private final StudyTaskRepository tasks;
    private final UserRepository users;
    private final ActivityRepository activities;
    private final XpService xpService;

    public PlannerService(StudyTaskRepository tasks, UserRepository users, ActivityRepository activities,
            XpService xpService) {
        this.tasks = tasks;
        this.users = users;
        this.activities = activities;
        this.xpService = xpService;
    }

    public List<TaskResponse> today(String userId) {
        return tasks.findByUser_IdAndDueDateOrderByDoneAsc(userId, LocalDate.now()).stream()
                .map(TaskResponse::from).toList();
    }

    public List<TaskResponse> upcoming(String userId) {
        return tasks.findByUser_IdAndDueDateGreaterThanOrderByDueDateAsc(userId, LocalDate.now()).stream()
                .map(TaskResponse::from).toList();
    }

    public List<TaskResponse> all(String userId) {
        return tasks.findAllByUser_Id(userId).stream().map(TaskResponse::from).toList();
    }

    @Transactional
    public TaskResponse create(String userId, TaskRequest request) {
        StudyTask task = new StudyTask();
        task.setUser(users.getReferenceById(userId));
        apply(task, request);
        StudyTask saved = tasks.save(task);
        if (saved.isDone()) recordCompletion(saved);
        return TaskResponse.from(saved);
    }

    @Transactional
    public TaskResponse update(String userId, String taskId, TaskRequest request) {
        StudyTask task = tasks.findByIdAndUser_Id(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found."));
        boolean wasDone = task.isDone();
        apply(task, request);
        StudyTask saved = tasks.save(task);
        if (!wasDone && saved.isDone()) recordCompletion(saved);
        return TaskResponse.from(saved);
    }

    @Transactional
    public void delete(String userId, String taskId) {
        tasks.delete(tasks.findByIdAndUser_Id(taskId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Task not found.")));
    }

    private void apply(StudyTask task, TaskRequest request) {
        if (request.title() != null) task.setTitle(request.title().trim());
        if (request.category() != null) task.setSubject(request.category());
        if (request.priority() != null) task.setType(request.priority());
        if (request.description() != null) task.setDescription(request.description());
        if (request.duration() != null) task.setDuration(request.duration());
        if (request.completed() != null) task.setDone(request.completed());
        if (request.dueDate() != null) task.setDueDate(request.dueDate());
    }

    private void recordCompletion(StudyTask task) {
        Activity activity = new Activity();
        activity.setUser(task.getUser());
        activity.setType(ActivityType.STUDY_TASK_COMPLETED);
        activity.setMetadata(
    "{\"taskId\":\"" + task.getId() +
    "\",\"taskTitle\":\"" + task.getTitle().replace("\\", "\\\\").replace("\"", "\\\"") + "\"}"
);
        activities.save(activity);
        xpService.awardCompletedStudyTask(task.getUser().getId(), task.getId());
    }

    public record TaskRequest(
            @NotBlank @Size(max = 160) String title,
            @Size(max = 100) String category,
            @Size(max = 60) String priority,
            @Size(max = 1000) String description,
            @Positive Integer duration,
            Boolean completed,
            LocalDate dueDate) { }

    public record TaskResponse(String id, String title, String category, String priority, String description,
            Integer duration, boolean completed, LocalDate dueDate) {
        static TaskResponse from(StudyTask task) {
            return new TaskResponse(task.getId(), task.getTitle(), task.getSubject(), task.getType(),
                    task.getDescription(), task.getDuration(), task.isDone(), task.getDueDate());
        }
    }
}
