import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Street } from './street';

describe('Street', () => {
  it('garde le prix choisi en changeant de rôle', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Street);
    const el: HTMLElement = fixture.nativeElement;
    await fixture.whenStable();
    const range = el.querySelector<HTMLInputElement>('#prix')!;
    range.value = '75';
    range.dispatchEvent(new Event('input'));
    fixture.componentInstance.role.set('sitter');
    await fixture.whenStable();
    expect(el.querySelector('h2')?.textContent).toContain('Devenez gardien');
    expect(el.querySelector('output')?.textContent).toContain('75 DT');
  });
});
