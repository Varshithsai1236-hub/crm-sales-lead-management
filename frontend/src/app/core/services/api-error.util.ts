import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorBody, ParsedApiError } from '../models/crm.models';

export const API_BASE_URL = 'http://localhost:8080/api';

export function parseApiError(err: unknown): ParsedApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        status: 0,
        message: 'Cannot reach Spring Boot backend at http://localhost:8080. Ensure the backend server is running.',
        fieldErrors: {},
      };
    }
    const body = err.error as ApiErrorBody | null;
    return {
      status: err.status,
      message: body?.message || err.message || 'An unexpected server error occurred.',
      fieldErrors: body?.fieldErrors ?? {},
    };
  }
  return {
    status: 500,
    message: 'An unexpected client error occurred.',
    fieldErrors: {},
  };
}
