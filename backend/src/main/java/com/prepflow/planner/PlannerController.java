package com.prepflow.planner;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/planner")
public class PlannerController {
    private final PlannerService planner;

    public PlannerController(PlannerService planner) {
        this.planner = planner;
    }

    @GetMapping("/today")
    public List<PlannerService.TaskResponse> today(@AuthenticationPrincipal String userId) {
        return planner.today(userId);
    }

    @GetMapping("/upcoming")
    public List<PlannerService.TaskResponse> upcoming(@AuthenticationPrincipal String userId) {
        return planner.upcoming(userId);
    }

    @GetMapping("/tasks")
    public List<PlannerService.TaskResponse> all(@AuthenticationPrincipal String userId) {
        return planner.all(userId);
    }

    @PostMapping("/tasks")
    public PlannerService.TaskResponse create(@AuthenticationPrincipal String userId,
            @Valid @RequestBody PlannerService.TaskRequest request) {
        return planner.create(userId, request);
    }

    @PutMapping("/tasks/{taskId}")
    public PlannerService.TaskResponse update(@AuthenticationPrincipal String userId, @PathVariable String taskId,
            @Valid @RequestBody PlannerService.TaskRequest request) {
        return planner.update(userId, taskId, request);
    }

    @DeleteMapping("/tasks/{taskId}")
    public void delete(@AuthenticationPrincipal String userId, @PathVariable String taskId) {
        planner.delete(userId, taskId);
    }
}
