package com.crm.leads.service;

import com.crm.leads.dto.CompanyRequest;
import com.crm.leads.dto.CompanyResponse;
import com.crm.leads.entity.Company;
import com.crm.leads.entity.enums.CompanyStatus;
import com.crm.leads.exception.BadRequestException;
import com.crm.leads.exception.ConflictException;
import com.crm.leads.exception.ResourceNotFoundException;
import com.crm.leads.repository.CompanyRepository;
import com.crm.leads.repository.ContactRepository;
import com.crm.leads.repository.LeadRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class CompanyService {

    private final CompanyRepository companyRepository;
    private final ContactRepository contactRepository;
    private final LeadRepository leadRepository;

    public CompanyService(
            CompanyRepository companyRepository,
            ContactRepository contactRepository,
            LeadRepository leadRepository
    ) {
        this.companyRepository = companyRepository;
        this.contactRepository = contactRepository;
        this.leadRepository = leadRepository;
    }

    @Transactional(readOnly = true)
    public List<CompanyResponse> findAll(String q, CompanyStatus status) {
        String query = normalizeQuery(q);
        return companyRepository.search(query, status).stream()
                .map(CompanyResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CompanyResponse findById(Long id) {
        return CompanyResponse.from(getEntity(id));
    }

    @Transactional
    public CompanyResponse create(CompanyRequest request) {
        String name = request.companyName().trim();
        if (companyRepository.existsByCompanyNameIgnoreCase(name)) {
            throw new ConflictException("A company with name '" + name + "' already exists");
        }
        Company company = new Company();
        applyFields(company, request);
        if (request.status() == null) {
            company.setStatus(CompanyStatus.ACTIVE);
        }
        return CompanyResponse.from(companyRepository.save(company));
    }

    @Transactional
    public CompanyResponse update(Long id, CompanyRequest request) {
        Company company = getEntity(id);
        String name = request.companyName().trim();
        if (companyRepository.existsByCompanyNameIgnoreCaseAndCompanyIdNot(name, id)) {
            throw new ConflictException("Another company with name '" + name + "' already exists");
        }
        applyFields(company, request);
        return CompanyResponse.from(companyRepository.save(company));
    }

    @Transactional
    public CompanyResponse updateStatus(Long id, String rawStatus) {
        Company company = getEntity(id);
        CompanyStatus nextStatus;
        try {
            nextStatus = CompanyStatus.valueOf(rawStatus.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid company status '" + rawStatus + "'. Allowed: ACTIVE, INACTIVE");
        }
        company.setStatus(nextStatus);
        return CompanyResponse.from(companyRepository.save(company));
    }

    @Transactional
    public void delete(Long id) {
        Company company = getEntity(id);
        if (contactRepository.existsByCompanyCompanyId(id) || leadRepository.existsByCompanyCompanyId(id)) {
            throw new ConflictException(
                    "Cannot delete company '" + company.getCompanyName()
                            + "' because contacts or leads are linked to it. Deactivate it to INACTIVE instead.");
        }
        companyRepository.delete(company);
    }

    public Company getEntity(Long id) {
        return companyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found with id: " + id));
    }

    private void applyFields(Company company, CompanyRequest request) {
        company.setCompanyName(request.companyName().trim());
        company.setIndustry(request.industry().trim());
        company.setWebsite(trimToNull(request.website()));
        company.setCity(request.city().trim());
        company.setPhone(request.phone().trim());
        if (request.status() != null) {
            company.setStatus(request.status());
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalizeQuery(String q) {
        return q == null ? null : q.trim();
    }
}
