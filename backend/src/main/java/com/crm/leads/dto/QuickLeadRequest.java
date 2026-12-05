package com.crm.leads.dto;

import com.crm.leads.entity.enums.LeadRating;
import com.crm.leads.entity.enums.LeadStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Supports registering a lead with either existing IDs or inline new company/contact objects.
 */
public record QuickLeadRequest(
        Long companyId,

        @Valid
        CompanyRequest newCompany,

        Long contactId,

        @Valid
        ContactQuickInput newContact,

        @NotBlank(message = "Lead source is required")
        @Size(max = 60, message = "Lead source must not exceed 60 characters")
        String leadSource,

        @NotBlank(message = "Assigned representative is required")
        @Size(max = 100, message = "Assigned representative must not exceed 100 characters")
        String assignedTo,

        LocalDate createdDate,

        LeadStatus status,

        LeadRating rating,

        String notes
) {
    public record ContactQuickInput(
            @NotBlank(message = "First name is required")
            @Size(max = 80, message = "First name must not exceed 80 characters")
            String firstName,

            @NotBlank(message = "Last name is required")
            @Size(max = 80, message = "Last name must not exceed 80 characters")
            String lastName,

            @Size(max = 100, message = "Designation must not exceed 100 characters")
            String designation,

            @NotBlank(message = "Email is required")
            @jakarta.validation.constraints.Email(message = "Email must be a valid email address")
            @Size(max = 150, message = "Email must not exceed 150 characters")
            String email,

            @NotBlank(message = "Phone is required")
            @jakarta.validation.constraints.Pattern(
                    regexp = "^[0-9+\\-\\s()]{7,20}$",
                    message = "Phone must be 7 to 20 valid characters"
            )
            String phone
    ) {
    }
}
