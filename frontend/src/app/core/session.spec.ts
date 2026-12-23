import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_URL } from './api';
import { connected, Session, withToken } from './session';

const token = (seconds: number) =>
  `x.${btoa(JSON.stringify({ sub: '7', role: 'OWNER', exp: Date.now() / 1000 + seconds }))}.x`;

describe('Session', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([withToken])), provideHttpClientTesting()],
    });
  });

  it('envoie le jeton à la passerelle seulement', () => {
    expect(TestBed.inject(Session).open(token(60))).toBe(true);
    const http = TestBed.inject(HttpClient);
    http.get(`${API_URL}/animals`).subscribe();
    http.get('https://ailleurs.example/x').subscribe();
    const calls = TestBed.inject(HttpTestingController);
    expect(calls.expectOne(`${API_URL}/animals`).request.headers.get('Authorization')).toContain('Bearer x.');
    expect(calls.expectOne('https://ailleurs.example/x').request.headers.has('Authorization')).toBe(false);
  });

  it('refuse un jeton expiré ou illisible', () => {
    const session = TestBed.inject(Session);
    expect(session.open(token(-5))).toBe(false);
    expect(session.open('nimporte quoi')).toBe(false);
    expect(session.token()).toBeNull();
  });

  it('demande la connexion puis garde la page voulue', () => {
    const guard = () => TestBed.runInInjectionContext(() => connected({} as never, { url: '/animaux' } as never));
    expect(TestBed.inject(Router).serializeUrl(guard() as never)).toBe('/connexion?suite=%2Fanimaux');
    TestBed.inject(Session).open(token(60));
    expect(guard()).toBe(true);
  });
});
