import { Tag } from './modellek';

// Státusz
export function statuszCimke(statusz: number | null): { szoveg: string; osztaly: string } {
  switch (statusz) {
    case 1:
      return { szoveg: 'Elfogadta', osztaly: 'cimke-zold' };
    case 2:
      return { szoveg: 'Talán', osztaly: 'cimke-sarga' };
    case 0:
      return { szoveg: 'Nem megy', osztaly: 'cimke-piros' };
    default:
      return { szoveg: 'Nincs válasz', osztaly: 'cimke-szurke' };
  }
}

// Monogram
export function monogram(nev: string | null | undefined): string {
  return (nev ?? '?')
    .split(' ')
    .filter((resz) => resz.length > 0)
    .map((resz) => resz[0].toUpperCase())
    .slice(0, 2)
    .join('');
}

// Név
export function tagNeve(tagok: Tag[], tagokId: number | null): string | null {
  if (tagokId === null) return null;
  return tagok.find((t) => t.tagok_id === tagokId)?.felhasznalo_nev ?? `#${tagokId} tag`;
}

export function szazalek(resz: number, egesz: number): number {
  return egesz > 0 ? Math.min(100, Math.round((Number(resz) / Number(egesz)) * 100)) : 0;
}
