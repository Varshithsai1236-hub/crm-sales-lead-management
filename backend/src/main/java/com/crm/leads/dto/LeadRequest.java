package com.crm.leads.dto;

import com.crm.leads.entity.enums.LeadRating;
import com.crm.leads.entity.enums.LeadStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record LeadRequest(
        @NotBlank(message = "Lead source is required")
        @Size(max = 60, message = "Lead source must not exceed 60 characters")
        String leadSource,

        @NotNull(message = "Company is required")
        Long companyId,

        Long contactId,

        @NotBlank(message = "Assigned representative is required")
        @Size(max = 100, message = "Assigned representative must not exceed 100 characters")
        String assignedTo,

        LocalDate createdDate,

        LeadStatus status,

        LeadRating rating,

        String notes
) {
}
