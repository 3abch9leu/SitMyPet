import { HttpErrorResponse } from '@angular/common/http';

/** Seule adresse connue du frontend : la passerelle. */
export const API_URL = 'http://localhost:8085/api';

/** Message à montrer quand un appel échoue. */
export function problem(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return e instanceof Error ? e.message : 'Une erreur est survenue.';
  if (e.status === 400 && e.error?.detail === 'Invalid request content.') return 'Vérifiez les champs du formulaire.';
  if (e.status === 413) return 'Cette photo est trop lourde.';
  return e.error?.detail ?? 'Le service ne répond pas. Réessayez dans un instant.';
}

/** Un champ laissé vide est envoyé comme absent. */
export function blankToNull<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, v === '' ? null : v])) as T;
}
