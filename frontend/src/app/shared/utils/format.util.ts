import { AbstractControl } from '@angular/forms';

export function formatInr(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function controlInvalid(control: AbstractControl | null): boolean {
  return !!control && control.invalid && (control.dirty || control.touched);
}

export function controlErrorText(
  control: AbstractControl | null,
  fieldLabel: string,
  serverError?: string
): string | null {
  if (serverError) {
    return serverError;
  }
  if (!control || !control.errors || !(control.dirty || control.touched)) {
    return null;
  }
  if (control.errors['required']) return `${fieldLabel} is required.`;
  if (control.errors['email']) return `Enter a valid email address.`;
  if (control.errors['min']) return `${fieldLabel} must be at least ${control.errors['min'].min}.`;
  if (control.errors['max']) return `${fieldLabel} must be at most ${control.errors['max'].max}.`;
  if (control.errors['maxlength']) {
    return `${fieldLabel} cannot exceed ${control.errors['maxlength'].requiredLength} characters.`;
  }
  if (control.errors['pattern']) return `${fieldLabel} format is invalid.`;
  return `${fieldLabel} is invalid.`;
}
