import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Company, CompanyRequest, CompanyStatus } from '../models/crm.models';
import { API_BASE_URL } from './api-error.util';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/companies`;

  getAll(q?: string, status?: CompanyStatus | ''): Observable<Company[]> {
    let params = new HttpParams();
    if (q?.trim()) params = params.set('q', q.trim());
    if (status) params = params.set('status', status);
    return this.http.get<Company[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Company> {
    return this.http.get<Company>(`${this.baseUrl}/${id}`);
  }

  create(payload: CompanyRequest): Observable<Company> {
    return this.http.post<Company>(this.baseUrl, payload);
  }

  update(id: number, payload: CompanyRequest): Observable<Company> {
    return this.http.put<Company>(`${this.baseUrl}/${id}`, payload);
  }

  updateStatus(id: number, status: CompanyStatus): Observable<Company> {
    return this.http.patch<Company>(`${this.baseUrl}/${id}/status`, { status });
  }

  delete(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${id}`);
  }
}
