import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Opportunity, OpportunityRequest, OpportunityStage } from '../models/crm.models';
import { API_BASE_URL } from './api-error.util';

@Injectable({ providedIn: 'root' })
export class OpportunityService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/opportunities`;

  getAll(filters?: {
    q?: string;
    leadId?: number | null;
    stage?: OpportunityStage | '';
    closeFrom?: string;
    closeTo?: string;
  }): Observable<Opportunity[]> {
    let params = new HttpParams();
    if (filters?.q?.trim()) params = params.set('q', filters.q.trim());
    if (filters?.leadId) params = params.set('leadId', String(filters.leadId));
    if (filters?.stage) params = params.set('stage', filters.stage);
    if (filters?.closeFrom) params = params.set('closeFrom', filters.closeFrom);
    if (filters?.closeTo) params = params.set('closeTo', filters.closeTo);
    return this.http.get<Opportunity[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Opportunity> {
    return this.http.get<Opportunity>(`${this.baseUrl}/${id}`);
  }

  create(payload: OpportunityRequest): Observable<Opportunity> {
    return this.http.post<Opportunity>(this.baseUrl, payload);
  }

  update(id: number, payload: OpportunityRequest): Observable<Opportunity> {
    return this.http.put<Opportunity>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${id}`);
  }
}
