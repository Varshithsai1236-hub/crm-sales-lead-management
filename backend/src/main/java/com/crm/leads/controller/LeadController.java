package com.crm.leads.controller;

import com.crm.leads.dto.LeadRequest;
import com.crm.leads.dto.LeadResponse;
import com.crm.leads.dto.QuickLeadRequest;
import com.crm.leads.dto.StatusUpdateRequest;
import com.crm.leads.entity.enums.LeadRating;
import com.crm.leads.entity.enums.LeadStatus;
import com.crm.leads.service.LeadService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/leads")
public class LeadController {

    private final LeadService leadService;

    public LeadController(LeadService leadService) {
        this.leadService = leadService;
    }

    @GetMapping
    public ResponseEntity<List<LeadResponse>> getAll(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) LeadStatus status,
            @RequestParam(required = false) LeadRating rating
    ) {
        return ResponseEntity.ok(leadService.findAll(q, companyId, status, rating));
    }

    @GetMapping("/{id}")
    public ResponseEntity<LeadResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(leadService.findById(id));
    }

    @PostMapping
    public ResponseEntity<LeadResponse> create(@Valid @RequestBody LeadRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(leadService.create(request));
    }

    @PostMapping("/quick")
    public ResponseEntity<LeadResponse> createQuick(@Valid @RequestBody QuickLeadRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(leadService.createQuick(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LeadResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody LeadRequest request
    ) {
        return ResponseEntity.ok(leadService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<LeadResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request
    ) {
        return ResponseEntity.ok(leadService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        leadService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Lead deleted successfully"));
    }
}
