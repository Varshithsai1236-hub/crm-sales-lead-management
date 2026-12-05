package com.crm.leads.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

public record ActivityCompleteRequest(
        LocalDateTime completedDate,

        @NotBlank(message = "Outcome is required when completing an activity")
        @Size(max = 150, message = "Outcome must not exceed 150 characters")
        String outcome,

        String notes
) {
}
