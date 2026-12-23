import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { tap } from 'rxjs';
import { API_URL } from './api';

interface User {
  id: number;
  role: string;
  exp: number;
}

const KEY = 'jeton';

/** Contenu du jeton, pour l'affichage seulement : c'est la passerelle qui le vérifie. */
function read(token: string | null): User | null {
  try {
    const { sub, role, exp } = JSON.parse(atob(token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return exp * 1000 > Date.now() ? { id: +sub, role, exp } : null;
  } catch {
    return null;
  }
}

/** Utilisateur connecté. La page Connexion appelle open(jeton) avec le jeton reçu de user-service. */
@Injectable({ providedIn: 'root' })
export class Session {
  readonly user = signal(read(sessionStorage.getItem(KEY)));

  open(token: string) {
    const user = read(token);
    if (user) sessionStorage.setItem(KEY, token);
    this.user.set(user);
    return !!user;
  }

  close() {
    sessionStorage.removeItem(KEY);
    this.user.set(null);
  }

  /** null si personne n'est connecté ou si le jeton a expiré. */
  token() {
    const user = this.user();
    if (user && user.exp * 1000 <= Date.now()) this.close();
    return this.user() && sessionStorage.getItem(KEY);
  }
}

/** Ajoute le jeton aux appels vers la passerelle, et à elle seule. */
export const withToken: HttpInterceptorFn = (request, next) => {
  const session = inject(Session);
  const router = inject(Router);
  const token = request.url.startsWith(API_URL) && session.token();
  if (!token) return next(request);
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({
      error: (e: HttpErrorResponse) => {
        if (e.status !== 401) return;
        session.close();
        router.navigate(['/connexion'], { queryParams: { suite: router.url } });
      },
    }),
  );
};

/** Pages réservées aux personnes connectées. */
export const connected: CanActivateFn = (_, state) =>
  !!inject(Session).token() || inject(Router).createUrlTree(['/connexion'], { queryParams: { suite: state.url } });
