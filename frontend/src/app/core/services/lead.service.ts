import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Lead, LeadRating, LeadRequest, LeadStatus, QuickLeadRequest } from '../models/crm.models';
import { API_BASE_URL } from './api-error.util';

@Injectable({ providedIn: 'root' })
export class LeadService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/leads`;

  getAll(filters?: {
    q?: string;
    companyId?: number | null;
    status?: LeadStatus | '';
    rating?: LeadRating | '';
  }): Observable<Lead[]> {
    let params = new HttpParams();
    if (filters?.q?.trim()) params = params.set('q', filters.q.trim());
    if (filters?.companyId) params = params.set('companyId', String(filters.companyId));
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.rating) params = params.set('rating', filters.rating);
    return this.http.get<Lead[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Lead> {
    return this.http.get<Lead>(`${this.baseUrl}/${id}`);
  }

  create(payload: LeadRequest): Observable<Lead> {
    return this.http.post<Lead>(this.baseUrl, payload);
  }

  createQuick(payload: QuickLeadRequest): Observable<Lead> {
    return this.http.post<Lead>(`${this.baseUrl}/quick`, payload);
  }

  update(id: number, payload: LeadRequest): Observable<Lead> {
    return this.http.put<Lead>(`${this.baseUrl}/${id}`, payload);
  }

  updateStatus(id: number, status: LeadStatus): Observable<Lead> {
    return this.http.patch<Lead>(`${this.baseUrl}/${id}/status`, { status });
  }

  delete(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${id}`);
  }
}
