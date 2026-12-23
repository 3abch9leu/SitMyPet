import { clock, END, fade, momentAt, MOMENTS, START } from './day';

describe('journée', () => {
  it('choisit le bon moment aux limites', () => {
    expect(momentAt(START)).toBe(MOMENTS[0]);
    expect(momentAt(1019)).toBe(MOMENTS[0]);
    expect(momentAt(1020)).toBe(MOMENTS[1]);
    expect(momentAt(END)).toBe(MOMENTS[2]);
  });

  it('fond les photos entre deux heures', () => {
    expect(fade(800, 840, 1020)).toBe(0);
    expect(fade(930, 840, 1020)).toBe(0.5);
    expect(fade(1100, 840, 1020)).toBe(1);
  });

  it("affiche l'heure", () => {
    expect(clock(485.7)).toBe('08:05');
  });
});
