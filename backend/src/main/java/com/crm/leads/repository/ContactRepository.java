package com.crm.leads.repository;

import com.crm.leads.entity.Contact;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ContactRepository extends JpaRepository<Contact, Long> {

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndContactIdNot(String email, Long contactId);

    boolean existsByCompanyCompanyId(Long companyId);

    @EntityGraph(attributePaths = {"company"})
    Optional<Contact> findWithCompanyByContactId(Long contactId);

    @EntityGraph(attributePaths = {"company"})
    @Query("""
            SELECT ct FROM Contact ct
            WHERE (:companyId IS NULL OR ct.company.companyId = :companyId)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(ct.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(ct.lastName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(ct.email) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(ct.designation) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(ct.company.companyName) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY ct.contactId DESC
            """)
    List<Contact> search(@Param("q") String q, @Param("companyId") Long companyId);
}
