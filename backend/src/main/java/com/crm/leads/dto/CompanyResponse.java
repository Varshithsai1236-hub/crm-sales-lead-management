package com.crm.leads.dto;

import com.crm.leads.entity.Company;
import com.crm.leads.entity.enums.CompanyStatus;

public record CompanyResponse(
        Long companyId,
        String companyName,
        String industry,
        String website,
        String city,
        String phone,
        CompanyStatus status
) {
    public static CompanyResponse from(Company company) {
        return new CompanyResponse(
                company.getCompanyId(),
                company.getCompanyName(),
                company.getIndustry(),
                company.getWebsite(),
                company.getCity(),
                company.getPhone(),
                company.getStatus()
        );
    }
}
