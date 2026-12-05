package com.crm.leads.service;

import com.crm.leads.dto.OpportunityRequest;
import com.crm.leads.dto.OpportunityResponse;
import com.crm.leads.entity.Lead;
import com.crm.leads.entity.Opportunity;
import com.crm.leads.entity.enums.LeadStatus;
import com.crm.leads.entity.enums.OpportunityStage;
import com.crm.leads.exception.BadRequestException;
import com.crm.leads.exception.ResourceNotFoundException;
import com.crm.leads.repository.OpportunityRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class OpportunityService {

    private final OpportunityRepository opportunityRepository;
    private final LeadService leadService;

    public OpportunityService(OpportunityRepository opportunityRepository, LeadService leadService) {
        this.opportunityRepository = opportunityRepository;
        this.leadService = leadService;
    }

    @Transactional(readOnly = true)
    public List<OpportunityResponse> findAll(
            String q,
            Long leadId,
            OpportunityStage stage,
            LocalDate closeFrom,
            LocalDate closeTo
    ) {
        String query = q == null ? null : q.trim();
        return opportunityRepository.search(query, leadId, stage, closeFrom, closeTo).stream()
                .map(OpportunityResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OpportunityResponse findById(Long id) {
        Opportunity opportunity = opportunityRepository.findWithDetailsByOpportunityId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Opportunity not found with id: " + id));
        return OpportunityResponse.from(opportunity);
    }

    @Transactional
    public OpportunityResponse create(OpportunityRequest request) {
        Lead lead = leadService.getEntity(request.leadId());
        if (lead.getStatus() != LeadStatus.QUALIFIED) {
            throw new BadRequestException(
                    "Opportunities can only be generated from a QUALIFIED lead (current lead status: "
                            + lead.getStatus() + ")");
        }

        Opportunity opportunity = new Opportunity();
        applyFields(opportunity, lead, request);
        return OpportunityResponse.from(opportunityRepository.save(opportunity));
    }

    @Transactional
    public OpportunityResponse update(Long id, OpportunityRequest request) {
        Opportunity opportunity = getEntity(id);
        Lead lead = leadService.getEntity(request.leadId());
        if (!opportunity.getLead().getLeadId().equals(lead.getLeadId())
                && lead.getStatus() != LeadStatus.QUALIFIED) {
            throw new BadRequestException("Target lead must have status QUALIFIED");
        }

        applyFields(opportunity, lead, request);
        return OpportunityResponse.from(opportunityRepository.save(opportunity));
    }

    @Transactional
    public void delete(Long id) {
        Opportunity opportunity = getEntity(id);
        opportunityRepository.delete(opportunity);
    }

    private Opportunity getEntity(Long id) {
        return opportunityRepository.findWithDetailsByOpportunityId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Opportunity not found with id: " + id));
    }

    private void applyFields(Opportunity opportunity, Lead lead, OpportunityRequest request) {
        OpportunityStage stage = request.stage() != null ? request.stage() : OpportunityStage.DISCOVERY;
        int probability = request.probability() != null ? request.probability() : defaultProbability(stage);

        opportunity.setLead(lead);
        opportunity.setOpportunityName(request.opportunityName().trim());
        opportunity.setEstimatedValue(request.estimatedValue());
        opportunity.setExpectedCloseDate(request.expectedCloseDate());
        opportunity.setStage(stage);
        opportunity.setProbability(probability);
    }

    private int defaultProbability(OpportunityStage stage) {
        return switch (stage) {
            case DISCOVERY -> 25;
            case PROPOSAL -> 50;
            case NEGOTIATION -> 75;
            case CLOSED_WON -> 100;
            case CLOSED_LOST -> 0;
        };
    }
}
