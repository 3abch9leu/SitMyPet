import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../core/api';
import { Home } from './home';

describe('Home', () => {
  const annonce = { id: 1, ownerId: 1, animalId: 2, dateDebut: '2027-01-04', dateFin: '2027-01-08', prix: 40, statut: 'Ouverte' };

  function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(Home);
    const http = TestBed.inject(HttpTestingController);
    return { fixture, http, request: http.expectOne((r) => r.url === `${API_URL}/announcements`), el: fixture.nativeElement as HTMLElement };
  }

  it("affiche les annonces de la passerelle avec le nom de l'animal", async () => {
    const { fixture, http, request, el } = setup();
    request.flush([annonce]);
    http.expectOne(`${API_URL}/animals/2`).flush({ id: 2, ownerId: 1, nom: 'Rex', espece: 'Chien' });
    await fixture.whenStable();
    const cards = el.querySelectorAll('.pet');
    expect(cards.length).toBe(1);
    expect(cards[0].textContent).toContain('Rex');
    expect(cards[0].textContent).toContain('04/01 au 08/01');
    expect(cards[0].textContent).toContain('40 DT');
    expect(el.textContent).not.toContain('exemples');
  });

  it("garde l'annonce si animal-service est arrêté", async () => {
    const { fixture, http, request, el } = setup();
    request.flush([annonce]);
    http.expectOne(`${API_URL}/animals/2`).flush('', { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(el.querySelector('.pet')?.textContent).toContain('Animal à garder');
  });

  it('signale les exemples si le service est arrêté, et les filtre', async () => {
    const { fixture, request, el } = setup();
    request.flush('', { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(el.querySelector('[role=status]')?.textContent).toContain('exemples');
    expect(el.querySelectorAll('.pet').length).toBe(7);
    el.querySelector<HTMLInputElement>('input[value=chat]')!.click();
    await fixture.whenStable();
    expect(el.querySelectorAll('.pet').length).toBe(2);
    expect(el.getAttribute('data-scene')).toBe('chat');
  });

  it("demande à l'API de filtrer", async () => {
    const { fixture, http, request, el } = setup();
    request.flush([]);
    await fixture.whenStable();
    el.querySelector<HTMLInputElement>('input[value=chat]')!.click();
    const next = http.expectOne((r) => r.url === `${API_URL}/announcements`);
    expect(next.request.params.get('espece')).toBe('chat');
    expect(next.request.params.has('ville')).toBe(false);
  });

  it('change les étapes pour les gardiens', async () => {
    const { fixture, request, el } = setup();
    request.flush([]);
    el.querySelectorAll<HTMLButtonElement>('.roles button')[1]?.click();
    await fixture.whenStable();
    [...el.querySelectorAll<HTMLButtonElement>('.roles button')][1].click();
    await fixture.whenStable();
    expect(el.querySelector('ol')?.textContent).toContain('Postulez');
  });
});
