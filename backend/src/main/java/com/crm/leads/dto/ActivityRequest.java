package com.crm.leads.dto;

import com.crm.leads.entity.enums.ActivityType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public record ActivityRequest(
        @NotNull(message = "Lead is required")
        Long leadId,

        @NotNull(message = "Activity type is required")
        ActivityType activityType,

        @NotBlank(message = "Subject is required")
        @Size(max = 150, message = "Subject must not exceed 150 characters")
        String subject,

        @NotNull(message = "Due date is required")
        LocalDateTime dueDate,

        LocalDateTime completedDate,

        @Size(max = 150, message = "Outcome must not exceed 150 characters")
        String outcome,

        String notes
) {
}
