package com.crm.leads.dto;

import java.math.BigDecimal;

public record CompanyAnalyticsResponse(
        Long companyId,
        String companyName,
        long leadCount,
        long activityCount,
        long opportunityCount,
        BigDecimal openPipelineValue,
        BigDecimal wonPipelineValue
) {
}
