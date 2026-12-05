package com.crm.leads.service;

import com.crm.leads.dto.ActivityResponse;
import com.crm.leads.dto.CompanyAnalyticsResponse;
import com.crm.leads.dto.DashboardSummaryResponse;
import com.crm.leads.entity.Activity;
import com.crm.leads.entity.Company;
import com.crm.leads.entity.Lead;
import com.crm.leads.entity.Opportunity;
import com.crm.leads.entity.enums.CompanyStatus;
import com.crm.leads.entity.enums.LeadStatus;
import com.crm.leads.entity.enums.OpportunityStage;
import com.crm.leads.repository.ActivityRepository;
import com.crm.leads.repository.CompanyRepository;
import com.crm.leads.repository.ContactRepository;
import com.crm.leads.repository.LeadRepository;
import com.crm.leads.repository.OpportunityRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    private final CompanyRepository companyRepository;
    private final ContactRepository contactRepository;
    private final LeadRepository leadRepository;
    private final ActivityRepository activityRepository;
    private final OpportunityRepository opportunityRepository;

    public DashboardService(
            CompanyRepository companyRepository,
            ContactRepository contactRepository,
            LeadRepository leadRepository,
            ActivityRepository activityRepository,
            OpportunityRepository opportunityRepository
    ) {
        this.companyRepository = companyRepository;
        this.contactRepository = contactRepository;
        this.leadRepository = leadRepository;
        this.activityRepository = activityRepository;
        this.opportunityRepository = opportunityRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        Map<String, Long> leadCountsByStatus = new LinkedHashMap<>();
        for (LeadStatus status : LeadStatus.values()) {
            leadCountsByStatus.put(status.name(), leadRepository.countByStatus(status));
        }

        Map<String, Long> opportunityCountsByStage = new LinkedHashMap<>();
        Map<String, BigDecimal> pipelineValueByStage = new LinkedHashMap<>();
        for (OpportunityStage stage : OpportunityStage.values()) {
            opportunityCountsByStage.put(stage.name(), opportunityRepository.countByStage(stage));
            pipelineValueByStage.put(stage.name(), opportunityRepository.sumEstimatedValueByStage(stage));
        }

        List<ActivityResponse> upcomingAndOverdue = activityRepository.findByCompletedDateIsNullOrderByDueDateAsc()
                .stream()
                .limit(8)
                .map(ActivityResponse::from)
                .toList();

        List<CompanyAnalyticsResponse> companyAnalytics = buildCompanyAnalytics();

        return new DashboardSummaryResponse(
                companyRepository.count(),
                companyRepository.countByStatus(CompanyStatus.ACTIVE),
                contactRepository.count(),
                leadRepository.count(),
                activityRepository.count(),
                activityRepository.countByCompletedDateIsNull(),
                activityRepository.countByCompletedDateIsNullAndDueDateBefore(LocalDateTime.now()),
                opportunityRepository.count(),
                opportunityRepository.sumOpenPipelineValue(),
                opportunityRepository.sumEstimatedValueByStage(OpportunityStage.CLOSED_WON),
                leadCountsByStatus,
                opportunityCountsByStage,
                pipelineValueByStage,
                upcomingAndOverdue,
                companyAnalytics
        );
    }

    private List<CompanyAnalyticsResponse> buildCompanyAnalytics() {
        List<Company> companies = companyRepository.search(null, null);
        List<Lead> leads = leadRepository.search(null, null, null, null);
        List<Activity> activities = activityRepository.search(null, null, null, null);
        List<Opportunity> opportunities = opportunityRepository.search(null, null, null, null, null);

        Map<Long, Long> leadsPerCompany = new LinkedHashMap<>();
        Map<Long, Long> activitiesPerCompany = new LinkedHashMap<>();
        Map<Long, Long> oppsPerCompany = new LinkedHashMap<>();
        Map<Long, BigDecimal> openPerCompany = new LinkedHashMap<>();
        Map<Long, BigDecimal> wonPerCompany = new LinkedHashMap<>();

        for (Lead lead : leads) {
            Long cid = lead.getCompany().getCompanyId();
            leadsPerCompany.merge(cid, 1L, Long::sum);
        }
        for (Activity activity : activities) {
            Long cid = activity.getLead().getCompany().getCompanyId();
            activitiesPerCompany.merge(cid, 1L, Long::sum);
        }
        for (Opportunity opp : opportunities) {
            Long cid = opp.getLead().getCompany().getCompanyId();
            oppsPerCompany.merge(cid, 1L, Long::sum);
            if (opp.getStage() == OpportunityStage.CLOSED_WON) {
                wonPerCompany.merge(cid, opp.getEstimatedValue(), BigDecimal::add);
            } else if (opp.getStage() != OpportunityStage.CLOSED_LOST) {
                openPerCompany.merge(cid, opp.getEstimatedValue(), BigDecimal::add);
            }
        }

        List<CompanyAnalyticsResponse> result = new ArrayList<>();
        for (Company company : companies) {
            Long cid = company.getCompanyId();
            result.add(new CompanyAnalyticsResponse(
                    cid,
                    company.getCompanyName(),
                    leadsPerCompany.getOrDefault(cid, 0L),
                    activitiesPerCompany.getOrDefault(cid, 0L),
                    oppsPerCompany.getOrDefault(cid, 0L),
                    openPerCompany.getOrDefault(cid, BigDecimal.ZERO),
                    wonPerCompany.getOrDefault(cid, BigDecimal.ZERO)
            ));
        }
        return result;
    }
}
