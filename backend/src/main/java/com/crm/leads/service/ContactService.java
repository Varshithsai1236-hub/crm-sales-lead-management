package com.crm.leads.service;

import com.crm.leads.dto.ContactRequest;
import com.crm.leads.dto.ContactResponse;
import com.crm.leads.entity.Company;
import com.crm.leads.entity.Contact;
import com.crm.leads.entity.enums.CompanyStatus;
import com.crm.leads.exception.BadRequestException;
import com.crm.leads.exception.ConflictException;
import com.crm.leads.exception.ResourceNotFoundException;
import com.crm.leads.repository.ContactRepository;
import com.crm.leads.repository.LeadRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class ContactService {

    private final ContactRepository contactRepository;
    private final CompanyService companyService;
    private final LeadRepository leadRepository;

    public ContactService(
            ContactRepository contactRepository,
            CompanyService companyService,
            LeadRepository leadRepository
    ) {
        this.contactRepository = contactRepository;
        this.companyService = companyService;
        this.leadRepository = leadRepository;
    }

    @Transactional(readOnly = true)
    public List<ContactResponse> findAll(String q, Long companyId) {
        String query = q == null ? null : q.trim();
        return contactRepository.search(query, companyId).stream()
                .map(ContactResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ContactResponse findById(Long id) {
        Contact contact = contactRepository.findWithCompanyByContactId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact not found with id: " + id));
        return ContactResponse.from(contact);
    }

    @Transactional
    public ContactResponse create(ContactRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (contactRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A contact with email '" + email + "' already exists");
        }
        Company company = companyService.getEntity(request.companyId());
        if (company.getStatus() == CompanyStatus.INACTIVE) {
            throw new BadRequestException("Cannot add a contact to an INACTIVE company");
        }

        Contact contact = new Contact();
        applyFields(contact, company, request, email);
        return ContactResponse.from(contactRepository.save(contact));
    }

    @Transactional
    public ContactResponse update(Long id, ContactRequest request) {
        Contact contact = getEntity(id);
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (contactRepository.existsByEmailIgnoreCaseAndContactIdNot(email, id)) {
            throw new ConflictException("Another contact with email '" + email + "' already exists");
        }
        Company company = companyService.getEntity(request.companyId());
        applyFields(contact, company, request, email);
        return ContactResponse.from(contactRepository.save(contact));
    }

    @Transactional
    public void delete(Long id) {
        Contact contact = getEntity(id);
        if (leadRepository.existsByContactContactId(id)) {
            throw new ConflictException(
                    "Cannot delete contact '" + contact.getFirstName() + " " + contact.getLastName()
                            + "' because one or more leads reference this contact.");
        }
        contactRepository.delete(contact);
    }

    public Contact getEntity(Long id) {
        return contactRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact not found with id: " + id));
    }

    private void applyFields(Contact contact, Company company, ContactRequest request, String normalizedEmail) {
        contact.setCompany(company);
        contact.setFirstName(request.firstName().trim());
        contact.setLastName(request.lastName().trim());
        contact.setDesignation(trimToNull(request.designation()));
        contact.setEmail(normalizedEmail);
        contact.setPhone(request.phone().trim());
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
