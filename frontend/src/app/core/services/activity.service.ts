import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Activity,
  ActivityCompleteRequest,
  ActivityRequest,
  ActivityType,
} from '../models/crm.models';
import { API_BASE_URL } from './api-error.util';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/activities`;

  getAll(filters?: {
    q?: string;
    leadId?: number | null;
    activityType?: ActivityType | '';
    completed?: boolean | null;
  }): Observable<Activity[]> {
    let params = new HttpParams();
    if (filters?.q?.trim()) params = params.set('q', filters.q.trim());
    if (filters?.leadId) params = params.set('leadId', String(filters.leadId));
    if (filters?.activityType) params = params.set('activityType', filters.activityType);
    if (filters?.completed !== undefined && filters?.completed !== null) {
      params = params.set('completed', String(filters.completed));
    }
    return this.http.get<Activity[]>(this.baseUrl, { params });
  }

  getById(id: number): Observable<Activity> {
    return this.http.get<Activity>(`${this.baseUrl}/${id}`);
  }

  create(payload: ActivityRequest): Observable<Activity> {
    return this.http.post<Activity>(this.baseUrl, payload);
  }

  update(id: number, payload: ActivityRequest): Observable<Activity> {
    return this.http.put<Activity>(`${this.baseUrl}/${id}`, payload);
  }

  markComplete(id: number, payload: ActivityCompleteRequest): Observable<Activity> {
    return this.http.patch<Activity>(`${this.baseUrl}/${id}/complete`, payload);
  }

  delete(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/${id}`);
  }
}
