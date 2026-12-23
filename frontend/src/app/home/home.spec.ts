import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../core/announcements';
import { Home } from './home';

describe('Home', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(Home);
    const request = TestBed.inject(HttpTestingController).expectOne(`${API_URL}/announcements`);
    const el: HTMLElement = fixture.nativeElement;
    return { fixture, request, el };
  }

  it('affiche les annonces reçues de la passerelle', async () => {
    const { fixture, request, el } = setup();
    request.flush([{ id: 1, ownerId: 1, animalId: 2, dateDebut: '2027-01-04', dateFin: '2027-01-08', prix: 40, statut: 'Ouverte' }]);
    await fixture.whenStable();
    expect(el.querySelector('.plate')?.textContent).toContain('04/01 au 08/01');
    expect(el.querySelector('.plate')?.textContent).toContain('40 DT');
    expect(el.querySelectorAll('.plate').length).toBe(1);
    expect(el.textContent).not.toContain('exemples');
  });

  it('signale les exemples si le service est arrêté', async () => {
    const { fixture, request, el } = setup();
    request.flush('', { status: 503, statusText: 'Service Unavailable' });
    await fixture.whenStable();
    expect(el.querySelector('app-doors [role=status]')?.textContent).toContain('exemples');
    expect(el.querySelectorAll('.plate').length).toBe(4);
  });

  it("change la scène avec l'heure", async () => {
    const { fixture, request, el } = setup();
    request.flush([]);
    fixture.componentInstance.go(1260);
    await fixture.whenStable();
    expect(el.querySelector<HTMLElement>('.scene img:last-child')?.style.opacity).toBe('1');
    expect(el.querySelector('time')?.textContent).toBe('21:00');
  });
});
