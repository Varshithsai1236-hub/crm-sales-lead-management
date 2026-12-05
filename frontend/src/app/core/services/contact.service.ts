import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Contact, ContactRequest } from '../models/crm.models';
import { API_BASE_URL } from './api-error.util';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/contacts`;

  getAll(q?: string, companyId?: number | null): Observable<Contact[]> {
    let params = new HttpParams();
    if (q?.trim()) params = params.set('q', q.trim());
    if (companyId) params = params.set('companyId', String(companyId));
    return this.http.get<Contact[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Contact> {
    return this.http.get<Contact>(`${this.baseUrl}/${id}`);
  }

  create(payload: ContactRequest): Observable<Contact> {
    return this.http.post<Contact>(this.baseUrl, payload);
  }

  update(id: number, payload: ContactRequest): Observable<Contact> {
    return this.http.put<Contact>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${id}`);
  }
}
