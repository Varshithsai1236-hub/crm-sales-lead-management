package com.crm.leads.dto;

import com.crm.leads.entity.enums.CompanyStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
        @NotBlank(message = "Company name is required")
        @Size(max = 150, message = "Company name must not exceed 150 characters")
        String companyName,

        @NotBlank(message = "Industry is required")
        @Size(max = 100, message = "Industry must not exceed 100 characters")
        String industry,

        @Size(max = 200, message = "Website URL must not exceed 200 characters")
        @Pattern(regexp = "^$|^(https?://).+$", message = "Website must start with http:// or https://")
        String website,

        @NotBlank(message = "City is required")
        @Size(max = 100, message = "City must not exceed 100 characters")
        String city,

        @NotBlank(message = "Phone is required")
        @Pattern(regexp = "^[0-9+\\-\\s()]{7,20}$", message = "Phone must be 7 to 20 valid characters")
        String phone,

        CompanyStatus status
) {
}
