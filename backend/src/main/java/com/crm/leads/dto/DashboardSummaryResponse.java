package com.crm.leads.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardSummaryResponse(
        long totalCompanies,
        long activeCompanies,
        long totalContacts,
        long totalLeads,
        long totalActivities,
        long pendingActivities,
        long overdueActivities,
        long totalOpportunities,
        BigDecimal openPipelineValue,
        BigDecimal wonPipelineValue,
        Map<String, Long> leadCountsByStatus,
        Map<String, Long> opportunityCountsByStage,
        Map<String, BigDecimal> pipelineValueByStage,
        List<ActivityResponse> upcomingAndOverdueActivities,
        List<CompanyAnalyticsResponse> companyAnalytics
) {
}
