package com.crm.leads.service;

import com.crm.leads.dto.CompanyResponse;
import com.crm.leads.dto.ContactRequest;
import com.crm.leads.dto.ContactResponse;
import com.crm.leads.dto.LeadRequest;
import com.crm.leads.dto.LeadResponse;
import com.crm.leads.dto.QuickLeadRequest;
import com.crm.leads.entity.Company;
import com.crm.leads.entity.Contact;
import com.crm.leads.entity.Lead;
import com.crm.leads.entity.enums.CompanyStatus;
import com.crm.leads.entity.enums.LeadRating;
import com.crm.leads.entity.enums.LeadStatus;
import com.crm.leads.exception.BadRequestException;
import com.crm.leads.exception.ConflictException;
import com.crm.leads.exception.ResourceNotFoundException;
import com.crm.leads.repository.ActivityRepository;
import com.crm.leads.repository.LeadRepository;
import com.crm.leads.repository.OpportunityRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
public class LeadService {

    private final LeadRepository leadRepository;
    private final CompanyService companyService;
    private final ContactService contactService;
    private final ActivityRepository activityRepository;
    private final OpportunityRepository opportunityRepository;

    public LeadService(
            LeadRepository leadRepository,
            CompanyService companyService,
            ContactService contactService,
            ActivityRepository activityRepository,
            OpportunityRepository opportunityRepository
    ) {
        this.leadRepository = leadRepository;
        this.companyService = companyService;
        this.contactService = contactService;
        this.activityRepository = activityRepository;
        this.opportunityRepository = opportunityRepository;
    }

    @Transactional(readOnly = true)
    public List<LeadResponse> findAll(String q, Long companyId, LeadStatus status, LeadRating rating) {
        String query = q == null ? null : q.trim();
        return leadRepository.search(query, companyId, status, rating).stream()
                .map(LeadResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public LeadResponse findById(Long id) {
        Lead lead = leadRepository.findWithDetailsByLeadId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found with id: " + id));
        return LeadResponse.from(lead);
    }

    @Transactional
    public LeadResponse create(LeadRequest request) {
        Company company = companyService.getEntity(request.companyId());
        if (company.getStatus() == CompanyStatus.INACTIVE) {
            throw new BadRequestException("Cannot register a new lead for an INACTIVE company");
        }
        Contact contact = resolveOptionalContact(company.getCompanyId(), request.contactId());

        Lead lead = new Lead();
        lead.setCompany(company);
        lead.setContact(contact);
        lead.setLeadSource(request.leadSource().trim());
        lead.setAssignedTo(request.assignedTo().trim());
        lead.setCreatedDate(request.createdDate() != null ? request.createdDate() : LocalDate.now());
        lead.setStatus(request.status() != null ? request.status() : LeadStatus.NEW);
        lead.setRating(request.rating() != null ? request.rating() : LeadRating.WARM);
        lead.setNotes(trimToNull(request.notes()));
        return LeadResponse.from(leadRepository.save(lead));
    }

    @Transactional
    public LeadResponse createQuick(QuickLeadRequest request) {
        Long resolvedCompanyId = request.companyId();
        if (request.newCompany() != null) {
            CompanyResponse createdCompany = companyService.create(request.newCompany());
            resolvedCompanyId = createdCompany.companyId();
        }
        if (resolvedCompanyId == null || resolvedCompanyId <= 0) {
            throw new BadRequestException("Select an existing company or enter a new company");
        }

        Long resolvedContactId = request.contactId();
        if (request.newContact() != null) {
            QuickLeadRequest.ContactQuickInput nc = request.newContact();
            ContactResponse createdContact = contactService.create(new ContactRequest(
                    resolvedCompanyId,
                    nc.firstName(),
                    nc.lastName(),
                    nc.designation(),
                    nc.email(),
                    nc.phone()
            ));
            resolvedContactId = createdContact.contactId();
        }

        return create(new LeadRequest(
                request.leadSource(),
                resolvedCompanyId,
                resolvedContactId,
                request.assignedTo(),
                request.createdDate(),
                request.status(),
                request.rating(),
                request.notes()
        ));
    }

    @Transactional
    public LeadResponse update(Long id, LeadRequest request) {
        Lead lead = getEntity(id);
        Company company = companyService.getEntity(request.companyId());
        Contact contact = resolveOptionalContact(company.getCompanyId(), request.contactId());

        lead.setCompany(company);
        lead.setContact(contact);
        lead.setLeadSource(request.leadSource().trim());
        lead.setAssignedTo(request.assignedTo().trim());
        if (request.createdDate() != null) {
            lead.setCreatedDate(request.createdDate());
        }
        if (request.status() != null) {
            lead.setStatus(request.status());
        }
        if (request.rating() != null) {
            lead.setRating(request.rating());
        }
        lead.setNotes(trimToNull(request.notes()));
        return LeadResponse.from(leadRepository.save(lead));
    }

    @Transactional
    public LeadResponse updateStatus(Long id, String rawStatus) {
        Lead lead = getEntity(id);
        LeadStatus nextStatus;
        try {
            nextStatus = LeadStatus.valueOf(rawStatus.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(
                    "Invalid lead status '" + rawStatus + "'. Allowed: NEW, CONTACTED, QUALIFIED, UNQUALIFIED, ARCHIVED");
        }
        lead.setStatus(nextStatus);
        return LeadResponse.from(leadRepository.save(lead));
    }

    @Transactional
    public void delete(Long id) {
        Lead lead = getEntity(id);
        if (activityRepository.existsByLeadLeadId(id) || opportunityRepository.existsByLeadLeadId(id)) {
            throw new ConflictException(
                    "Cannot delete lead #" + id
                            + " because follow-up activities or opportunities are linked to it. Archive the lead instead.");
        }
        leadRepository.delete(lead);
    }

    public Lead getEntity(Long id) {
        return leadRepository.findWithDetailsByLeadId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found with id: " + id));
    }

    private Contact resolveOptionalContact(Long companyId, Long contactId) {
        if (contactId == null) {
            return null;
        }
        Contact contact = contactService.getEntity(contactId);
        if (!contact.getCompany().getCompanyId().equals(companyId)) {
            throw new BadRequestException("Selected contact does not belong to the selected company");
        }
        return contact;
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
