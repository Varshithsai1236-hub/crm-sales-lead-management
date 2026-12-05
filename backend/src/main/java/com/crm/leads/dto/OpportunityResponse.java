package com.crm.leads.dto;

import com.crm.leads.entity.Opportunity;
import com.crm.leads.entity.enums.OpportunityStage;
import java.math.BigDecimal;
import java.time.LocalDate;

public record OpportunityResponse(
        Long opportunityId,
        Long leadId,
        String companyName,
        String assignedTo,
        String opportunityName,
        BigDecimal estimatedValue,
        LocalDate expectedCloseDate,
        OpportunityStage stage,
        Integer probability
) {
    public static OpportunityResponse from(Opportunity opportunity) {
        return new OpportunityResponse(
                opportunity.getOpportunityId(),
                opportunity.getLead().getLeadId(),
                opportunity.getLead().getCompany().getCompanyName(),
                opportunity.getLead().getAssignedTo(),
                opportunity.getOpportunityName(),
                opportunity.getEstimatedValue(),
                opportunity.getExpectedCloseDate(),
                opportunity.getStage(),
                opportunity.getProbability()
        );
    }
}
