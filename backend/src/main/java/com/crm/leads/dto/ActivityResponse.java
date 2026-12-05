package com.crm.leads.dto;

import com.crm.leads.entity.Activity;
import com.crm.leads.entity.enums.ActivityType;
import java.time.LocalDateTime;

public record ActivityResponse(
        Long activityId,
        Long leadId,
        String companyName,
        String assignedTo,
        ActivityType activityType,
        String subject,
        LocalDateTime dueDate,
        LocalDateTime completedDate,
        String outcome,
        String notes,
        boolean completed,
        boolean overdue
) {
    public static ActivityResponse from(Activity activity) {
        boolean isCompleted = activity.getCompletedDate() != null;
        boolean isOverdue = !isCompleted && activity.getDueDate().isBefore(LocalDateTime.now());
        return new ActivityResponse(
                activity.getActivityId(),
                activity.getLead().getLeadId(),
                activity.getLead().getCompany().getCompanyName(),
                activity.getLead().getAssignedTo(),
                activity.getActivityType(),
                activity.getSubject(),
                activity.getDueDate(),
                activity.getCompletedDate(),
                activity.getOutcome(),
                activity.getNotes(),
                isCompleted,
                isOverdue
        );
    }
}
