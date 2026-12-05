package com.crm.leads.dto;

import com.crm.leads.entity.Contact;

public record ContactResponse(
        Long contactId,
        Long companyId,
        String companyName,
        String firstName,
        String lastName,
        String fullName,
        String designation,
        String email,
        String phone
) {
    public static ContactResponse from(Contact contact) {
        return new ContactResponse(
                contact.getContactId(),
                contact.getCompany().getCompanyId(),
                contact.getCompany().getCompanyName(),
                contact.getFirstName(),
                contact.getLastName(),
                contact.getFirstName() + " " + contact.getLastName(),
                contact.getDesignation(),
                contact.getEmail(),
                contact.getPhone()
        );
    }
}
