import { EXAMPLES, MAX_PRICE, search } from './pets';

describe('search', () => {
  const all = { espece: '', from: '', to: '', max: MAX_PRICE };
  const names = (s: Partial<typeof all>) => search(EXAMPLES, { ...all, ...s }).map((p) => p.nom);

  it('filtre par animal, dates et prix', () => {
    expect(names({}).length).toBe(EXAMPLES.length);
    expect(names({ espece: 'chat' })).toEqual(['Paprika', 'Plume']);
    expect(names({ from: '2027-02-06', to: '2027-02-14' })).toEqual(['Oscar', 'Plume']);
    expect(names({ max: 35 })).toEqual(['Noisette', 'Gris-Gris']);
  });

  it('au maximum, le prix ne limite plus rien', () => {
    expect(search([{ ...EXAMPLES[0], prix: 250 }], all).length).toBe(1);
  });
});
