package com.crm.leads.repository;

import com.crm.leads.entity.Company;
import com.crm.leads.entity.enums.CompanyStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CompanyRepository extends JpaRepository<Company, Long> {

    boolean existsByCompanyNameIgnoreCase(String companyName);

    boolean existsByCompanyNameIgnoreCaseAndCompanyIdNot(String companyName, Long companyId);

    long countByStatus(CompanyStatus status);

    @Query("""
            SELECT c FROM Company c
            WHERE (:status IS NULL OR c.status = :status)
              AND (:q IS NULL OR :q = ''
                   OR LOWER(c.companyName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.industry) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.city) LIKE LOWER(CONCAT('%', :q, '%')))
            ORDER BY c.companyId DESC
            """)
    List<Company> search(@Param("q") String q, @Param("status") CompanyStatus status);
}
