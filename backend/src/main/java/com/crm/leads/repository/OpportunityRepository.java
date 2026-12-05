package com.crm.leads.repository;

import com.crm.leads.entity.Opportunity;
import com.crm.leads.entity.enums.OpportunityStage;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface OpportunityRepository extends JpaRepository<Opportunity, Long> {

    boolean existsByLeadLeadId(Long leadId);

    long countByStage(OpportunityStage stage);

    @Query("SELECT COALESCE(SUM(o.estimatedValue), 0) FROM Opportunity o WHERE o.stage = :stage")
    BigDecimal sumEstimatedValueByStage(@Param("stage") OpportunityStage stage);

    @Query("SELECT COALESCE(SUM(o.estimatedValue), 0) FROM Opportunity o WHERE o.stage NOT IN ('CLOSED_WON', 'CLOSED_LOST')")
    BigDecimal sumOpenPipelineValue();

    @EntityGraph(attributePaths = {"lead", "lead.company"})
    Optional<Opportunity> findWithDetailsByOpportunityId(Long opportunityId);

    @EntityGraph(attributePaths = {"lead", "lead.company"})
    @Query("""
            SELECT o FROM Opportunity o
            WHERE (:leadId IS NULL OR o.lead.leadId = :leadId)
              AND (:stage IS NULL OR o.stage = :stage)
              AND (:closeFrom IS NULL OR o.expectedCloseDate >= :closeFrom)
              AND (:closeTo IS NULL OR o.expectedCloseDate <= :closeTo)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(o.opportunityName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(o.lead.company.companyName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(o.lead.assignedTo) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY o.expectedCloseDate ASC, o.opportunityId DESC
            """)
    List<Opportunity> search(
            @Param("q") String q,
            @Param("leadId") Long leadId,
            @Param("stage") OpportunityStage stage,
            @Param("closeFrom") LocalDate closeFrom,
            @Param("closeTo") LocalDate closeTo
    );
}
