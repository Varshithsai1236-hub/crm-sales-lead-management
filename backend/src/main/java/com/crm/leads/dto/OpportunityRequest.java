package com.crm.leads.dto;

import com.crm.leads.entity.enums.OpportunityStage;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record OpportunityRequest(
        @NotNull(message = "Lead is required")
        Long leadId,

        @NotBlank(message = "Opportunity name is required")
        @Size(max = 150, message = "Opportunity name must not exceed 150 characters")
        String opportunityName,

        @NotNull(message = "Estimated value is required")
        @DecimalMin(value = "0.00", inclusive = true, message = "Estimated value must be non-negative")
        BigDecimal estimatedValue,

        @NotNull(message = "Expected close date is required")
        LocalDate expectedCloseDate,

        OpportunityStage stage,

        @Min(value = 0, message = "Probability must be between 0 and 100")
        @Max(value = 100, message = "Probability must be between 0 and 100")
        Integer probability
) {
}
