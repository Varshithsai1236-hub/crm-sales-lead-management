package com.crm.leads.service;

import com.crm.leads.dto.ActivityCompleteRequest;
import com.crm.leads.dto.ActivityRequest;
import com.crm.leads.dto.ActivityResponse;
import com.crm.leads.entity.Activity;
import com.crm.leads.entity.Lead;
import com.crm.leads.entity.enums.ActivityType;
import com.crm.leads.entity.enums.LeadStatus;
import com.crm.leads.exception.BadRequestException;
import com.crm.leads.exception.ResourceNotFoundException;
import com.crm.leads.repository.ActivityRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ActivityService {

    private final ActivityRepository activityRepository;
    private final LeadService leadService;

    public ActivityService(ActivityRepository activityRepository, LeadService leadService) {
        this.activityRepository = activityRepository;
        this.leadService = leadService;
    }

    @Transactional(readOnly = true)
    public List<ActivityResponse> findAll(String q, Long leadId, ActivityType activityType, Boolean completed) {
        String query = q == null ? null : q.trim();
        return activityRepository.search(query, leadId, activityType, completed).stream()
                .map(ActivityResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ActivityResponse findById(Long id) {
        Activity activity = activityRepository.findWithDetailsByActivityId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Activity not found with id: " + id));
        return ActivityResponse.from(activity);
    }

    @Transactional
    public ActivityResponse create(ActivityRequest request) {
        Lead lead = leadService.getEntity(request.leadId());
        if (lead.getStatus() == LeadStatus.ARCHIVED) {
            throw new BadRequestException("Cannot schedule an activity for an ARCHIVED lead");
        }
        validateCompletionFields(request.completedDate(), request.outcome());

        Activity activity = new Activity();
        applyFields(activity, lead, request);
        return ActivityResponse.from(activityRepository.save(activity));
    }

    @Transactional
    public ActivityResponse update(Long id, ActivityRequest request) {
        Activity activity = getEntity(id);
        Lead lead = leadService.getEntity(request.leadId());
        validateCompletionFields(request.completedDate(), request.outcome());

        applyFields(activity, lead, request);
        return ActivityResponse.from(activityRepository.save(activity));
    }

    @Transactional
    public ActivityResponse markCompleted(Long id, ActivityCompleteRequest request) {
        Activity activity = getEntity(id);
        activity.setCompletedDate(request.completedDate() != null ? request.completedDate() : LocalDateTime.now());
        activity.setOutcome(request.outcome().trim());
        String notes = trimToNull(request.notes());
        if (notes != null) {
            activity.setNotes(notes);
        }
        return ActivityResponse.from(activityRepository.save(activity));
    }

    @Transactional
    public void delete(Long id) {
        Activity activity = getEntity(id);
        activityRepository.delete(activity);
    }

    private Activity getEntity(Long id) {
        return activityRepository.findWithDetailsByActivityId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Activity not found with id: " + id));
    }

    private void applyFields(Activity activity, Lead lead, ActivityRequest request) {
        activity.setLead(lead);
        activity.setActivityType(request.activityType());
        activity.setSubject(request.subject().trim());
        activity.setDueDate(request.dueDate());
        activity.setCompletedDate(request.completedDate());
        activity.setOutcome(trimToNull(request.outcome()));
        activity.setNotes(trimToNull(request.notes()));
    }

    private void validateCompletionFields(LocalDateTime completedDate, String outcome) {
        if (completedDate != null && (outcome == null || outcome.trim().isEmpty())) {
            throw new BadRequestException("Outcome is required when marking an activity as completed");
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
