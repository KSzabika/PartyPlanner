import { WritableSignal, effect, signal } from '@angular/core';
import { Buli, Tag } from './modellek';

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

// A monogram (profilkép) választható színei
export const AVATAR_SZINEK = [
  { kod: '#fde047', nev: 'Sárga' },
  { kod: '#a78bfa', nev: 'Lila' },
  { kod: '#f472b6', nev: 'Rózsaszín' },
  { kod: '#5eead4', nev: 'Menta' },
  { kod: '#fdba74', nev: 'Narancs' },
  { kod: '#93c5fd', nev: 'Kék' },
  { kod: '#86efac', nev: 'Zöld' },
  { kod: '#fca5a5', nev: 'Piros' },
];

// Választható profilképek: figura-01 … figura-24 (public/avatarok, a backend is ezeket fogadja el)
export const AVATAROK = Array.from({ length: 24 }, (_, i) => `figura-${String(i + 1).padStart(2, '0')}`);

// Akinek nincs választott színe, az azonosítója alapján kap egyet, így mindenhol ugyanaz
export function avatarSzin(felhasznaloId: number | null | undefined, szin: string | null | undefined): string {
  return szin || AVATAR_SZINEK[(felhasznaloId ?? 0) % AVATAR_SZINEK.length].kod;
}

export function tagSzin(tagok: Tag[], tagokId: number | null): string {
  const tag = tagok.find((t) => t.tagok_id === tagokId);
  return avatarSzin(tag?.felhasznalo_id, tag?.felhasznalo_szin);
}

export function tagKep(tagok: Tag[], tagokId: number | null): string | null {
  return tagok.find((t) => t.tagok_id === tagokId)?.felhasznalo_avatar ?? null;
}

// A buli jegyének választható színei (az árnyalatok a styles.css-ben vannak)
export const BULI_SZINEK = [
  { kod: 'lila', nev: 'Lila' },
  { kod: 'rozsaszin', nev: 'Rózsaszín' },
  { kod: 'piros', nev: 'Piros' },
  { kod: 'narancs', nev: 'Narancs' },
  { kod: 'zold', nev: 'Zöld' },
  { kod: 'turkiz', nev: 'Türkiz' },
  { kod: 'kek', nev: 'Kék' },
  { kod: 'ejfel', nev: 'Éjfél' },
];

// Amelyik bulinak nincs választott színe, az a sorszáma alapján kap egyet
export function buliSzinKod(buli: Buli): string {
  return buli.buli_szin || ['lila', 'turkiz', 'narancs'][buli.buli_id % 3];
}

// CSS osztály: a kártyán és bent is ugyanaz
export function buliSzin(buli: Buli): string {
  return `jegyszin-${buliSzinKod(buli)}`;
}

// Mai nap: 2027-01-09 (dátummezőhöz)
export function maiDatum(): string {
  const d = new Date();
  const ketto = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${ketto(d.getMonth() + 1)}-${ketto(d.getDate())}`;
}

// Név
export function tagNeve(tagok: Tag[], tagokId: number | null): string | null {
  if (tagokId === null) return null;
  return tagok.find((t) => t.tagok_id === tagokId)?.felhasznalo_nev ?? `#${tagokId} tag`;
}

export function szazalek(resz: number, egesz: number): number {
  return egesz > 0 ? Math.min(100, Math.round((Number(resz) / Number(egesz)) * 100)) : 0;
}

// Időpont: 1830, 18.30, 18:30, 18 → 18:30
export function idoNormal(szoveg: string): string | null {
  const s = szoveg.trim().replace(/[.\s]/g, ':');
  const talalat = s.match(/^(\d{1,2})(?::?(\d{2}))?$/);
  if (!talalat) return null;
  const ora = Number(talalat[1]);
  const perc = Number(talalat[2] ?? 0);
  if (ora > 23 || perc > 59) return null;
  return `${String(ora).padStart(2, '0')}:${String(perc).padStart(2, '0')}`;
}

// Vezetők (holtverseny is)
export function vezetok<T extends { igen_szavazatok: number }>(lista: T[]): T[] {
  const legtobb = Math.max(0, ...lista.map((e) => Number(e.igen_szavazatok)));
  return legtobb > 0 ? lista.filter((e) => Number(e.igen_szavazatok) === legtobb) : [];
}

// Űrlap megőrzése frissítéskor (jelszó nélkül)
export function mentettModell<T extends object>(kulcs: string, alap: T, kihagy: (keyof T)[] = []): WritableSignal<T> {
  let mentett: Partial<T> = {};
  try {
    mentett = JSON.parse(sessionStorage.getItem(kulcs) ?? '{}');
  } catch {
  }
  const modell = signal<T>({ ...alap, ...mentett });

  effect(() => {
    const ertek: Partial<T> = { ...modell() };
    for (const k of kihagy) delete ertek[k];
    try {
      sessionStorage.setItem(kulcs, JSON.stringify(ertek));
    } catch {
    }
  });

  return modell;
}

// Sikeres küldés után
export function mentesTorles(kulcs: string): void {
  try {
    sessionStorage.removeItem(kulcs);
  } catch {
  }
}

// Ezres tagolás: 12345 → 12 345
export function ezres(szam: number | string): string {
  return String(Math.round(Number(szam))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

// Mennyiség tartománnyal és tizedesvesszővel: 2, 2.5 → 2–2,5 l
export function tartomany(min: number | null, max: number | null, egyseg: string): string {
  const also = tizedes(min);
  const felso = tizedes(max);
  return `${also === felso ? also : `${also}–${felso}`} ${egyseg}`;
}

export function tizedes(szam: number | null): string {
  return String(szam ?? 0).replace('.', ',');
}

// Látványterv színei a tételekhez
const TETEL_SZINEK = ['var(--lila)', 'var(--rozsa)', 'var(--sarga)', 'var(--menta)', 'var(--narancs)'];
export function tetelSzin(i: number): string {
  return TETEL_SZINEK[i % TETEL_SZINEK.length];
}

// Teendő határidejének rövid, színezhető címkéje: lejárt / ma / holnap / N nap múlva
export function hataridoCimke(hatarido: string | null): { szoveg: string; osztaly: string } {
  if (!hatarido) return { szoveg: '', osztaly: '' };
  const datum = new Date(hatarido);
  if (datum.getTime() < Date.now()) return { szoveg: 'lejárt', osztaly: 'lejart' };
  const nap = new Date(datum);
  nap.setHours(0, 0, 0, 0);
  const ma = new Date();
  ma.setHours(0, 0, 0, 0);
  const kulonbseg = Math.round((nap.getTime() - ma.getTime()) / 86_400_000);
  if (kulonbseg === 0) return { szoveg: 'ma', osztaly: 'surgos' };
  if (kulonbseg === 1) return { szoveg: 'holnap', osztaly: 'surgos' };
  return { szoveg: `${kulonbseg} nap múlva`, osztaly: kulonbseg <= 3 ? 'surgos' : '' };
}
