import { clock, END, lightAt, momentAt, MOMENTS, START } from './day';

describe('journée', () => {
  it('choisit le bon moment aux limites', () => {
    expect(momentAt(START)).toBe(MOMENTS[0]);
    expect(momentAt(569).dog).toBe('sit');
    expect(momentAt(570).dog).toBe('walk');
    expect(momentAt(END)).toBe(MOMENTS[MOMENTS.length - 1]);
  });

  it('passe du jour à la nuit', () => {
    expect(lightAt(START).wall).toBe('rgb(90 63 192)');
    expect(lightAt(END).wall).toBe('rgb(27 20 64)');
    expect(lightAt(600).beam).toBeCloseTo(0.26);
  });

  it("affiche l'heure", () => {
    expect(clock(485.7)).toBe('08:05');
  });
});
