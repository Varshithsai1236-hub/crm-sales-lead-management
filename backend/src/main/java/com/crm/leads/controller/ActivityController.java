package com.crm.leads.controller;

import com.crm.leads.dto.ActivityCompleteRequest;
import com.crm.leads.dto.ActivityRequest;
import com.crm.leads.dto.ActivityResponse;
import com.crm.leads.entity.enums.ActivityType;
import com.crm.leads.service.ActivityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {

    private final ActivityService activityService;

    public ActivityController(ActivityService activityService) {
        this.activityService = activityService;
    }

    @GetMapping
    public ResponseEntity<List<ActivityResponse>> getAll(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long leadId,
            @RequestParam(required = false) ActivityType activityType,
            @RequestParam(required = false) Boolean completed
    ) {
        return ResponseEntity.ok(activityService.findAll(q, leadId, activityType, completed));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ActivityResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(activityService.findById(id));
    }

    @PostMapping
    public ResponseEntity<ActivityResponse> create(@Valid @RequestBody ActivityRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(activityService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ActivityResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ActivityRequest request
    ) {
        return ResponseEntity.ok(activityService.update(id, request));
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<ActivityResponse> markCompleted(
            @PathVariable Long id,
            @Valid @RequestBody ActivityCompleteRequest request
    ) {
        return ResponseEntity.ok(activityService.markCompleted(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        activityService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Activity deleted successfully"));
    }
}
