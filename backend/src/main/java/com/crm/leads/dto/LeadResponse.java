package com.crm.leads.dto;

import com.crm.leads.entity.Lead;
import com.crm.leads.entity.enums.LeadRating;
import com.crm.leads.entity.enums.LeadStatus;
import java.time.LocalDate;

public record LeadResponse(
        Long leadId,
        String leadSource,
        Long companyId,
        String companyName,
        Long contactId,
        String contactName,
        String assignedTo,
        LocalDate createdDate,
        LeadStatus status,
        LeadRating rating,
        String notes
) {
    public static LeadResponse from(Lead lead) {
        Long contactId = lead.getContact() != null ? lead.getContact().getContactId() : null;
        String contactName = lead.getContact() != null
                ? lead.getContact().getFirstName() + " " + lead.getContact().getLastName()
                : null;
        return new LeadResponse(
                lead.getLeadId(),
                lead.getLeadSource(),
                lead.getCompany().getCompanyId(),
                lead.getCompany().getCompanyName(),
                contactId,
                contactName,
                lead.getAssignedTo(),
                lead.getCreatedDate(),
                lead.getStatus(),
                lead.getRating(),
                lead.getNotes()
        );
    }
}
