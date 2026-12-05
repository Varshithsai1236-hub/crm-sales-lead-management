package com.crm.leads.repository;

import com.crm.leads.entity.Activity;
import com.crm.leads.entity.enums.ActivityType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ActivityRepository extends JpaRepository<Activity, Long> {

    boolean existsByLeadLeadId(Long leadId);

    long countByCompletedDateIsNull();

    long countByCompletedDateIsNullAndDueDateBefore(LocalDateTime now);

    @EntityGraph(attributePaths = {"lead", "lead.company"})
    Optional<Activity> findWithDetailsByActivityId(Long activityId);

    @EntityGraph(attributePaths = {"lead", "lead.company"})
    List<Activity> findByCompletedDateIsNullOrderByDueDateAsc();

    @EntityGraph(attributePaths = {"lead", "lead.company"})
    @Query("""
            SELECT a FROM Activity a
            WHERE (:leadId IS NULL OR a.lead.leadId = :leadId)
              AND (:activityType IS NULL OR a.activityType = :activityType)
              AND (:completed IS NULL
                   OR (:completed = true AND a.completedDate IS NOT NULL)
                   OR (:completed = false AND a.completedDate IS NULL))
              AND (:q IS NULL OR :q = ''
                   OR LOWER(a.subject) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.lead.company.companyName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.lead.assignedTo) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY a.dueDate ASC, a.activityId DESC
            """)
    List<Activity> search(
            @Param("q") String q,
            @Param("leadId") Long leadId,
            @Param("activityType") ActivityType activityType,
            @Param("completed") Boolean completed
    );
}
