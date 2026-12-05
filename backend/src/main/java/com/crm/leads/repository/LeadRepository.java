package com.crm.leads.repository;

import com.crm.leads.entity.Lead;
import com.crm.leads.entity.enums.LeadRating;
import com.crm.leads.entity.enums.LeadStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LeadRepository extends JpaRepository<Lead, Long> {

    boolean existsByCompanyCompanyId(Long companyId);

    boolean existsByContactContactId(Long contactId);

    long countByStatus(LeadStatus status);

    @EntityGraph(attributePaths = {"company", "contact"})
    Optional<Lead> findWithDetailsByLeadId(Long leadId);

    @EntityGraph(attributePaths = {"company", "contact"})
    @Query("""
            SELECT l FROM Lead l
            LEFT JOIN l.contact ct
            WHERE (:companyId IS NULL OR l.company.companyId = :companyId)
              AND (:status IS NULL OR l.status = :status)
              AND (:rating IS NULL OR l.rating = :rating)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(l.assignedTo) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(l.leadSource) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(l.company.companyName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR (ct IS NOT NULL AND (LOWER(ct.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
                       OR LOWER(ct.lastName) LIKE LOWER(CONCAT('%', :q, '%')))))
            ORDER BY l.leadId DESC
            """)
    List<Lead> search(
            @Param("q") String q,
            @Param("companyId") Long companyId,
            @Param("status") LeadStatus status,
            @Param("rating") LeadRating rating
    );
}
