package com.crm.leads.controller;

import com.crm.leads.dto.CompanyRequest;
import com.crm.leads.dto.CompanyResponse;
import com.crm.leads.dto.StatusUpdateRequest;
import com.crm.leads.entity.enums.CompanyStatus;
import com.crm.leads.service.CompanyService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    public ResponseEntity<List<CompanyResponse>> getAll(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) CompanyStatus status
    ) {
        return ResponseEntity.ok(companyService.findAll(q, status));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CompanyResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(companyService.findById(id));
    }

    @PostMapping
    public ResponseEntity<CompanyResponse> create(@Valid @RequestBody CompanyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(companyService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<CompanyResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody CompanyRequest request
    ) {
        return ResponseEntity.ok(companyService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<CompanyResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request
    ) {
        return ResponseEntity.ok(companyService.updateStatus(id, request.status()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        companyService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Company deleted successfully"));
    }
}
