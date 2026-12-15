export interface Felhasznalo {
  felhasznalo_id: number;
  felhasznalo_nev: string;
  felhasznalo_email: string;
  felhasznalo_szuletesi_datum: string | null;
}

export interface Buli {
  buli_id: number;
  buli_nev: string;
  felhasznalo_id: number;
  buli_datum: string;
  buli_helyszin: string | null;
  meghivo_kod: string;
  buli_egyenlo_elosztas: number;
}

export interface Tag {
  tagok_id: number;
  buli_id: number;
  felhasznalo_id: number;
  tagok_szervezo: number;
  tagok_statusz: number | null;
  felhasznalo_nev: string;
  felhasznalo_email: string;
}

export interface Teendo {
  teendo_id: number;
  buli_id: number;
  tagok_id: number | null;
  teendo_hatarido: string | null;
  teendo_statusz: number;
  teendo_nev: string;
  // Csak a bevásárlás-teendőnél: hol tart a lista
  bevasarlas?: { osszes: number; vallalt: number; megvett: number };
}

export interface Kiadas {
  penzugy_id: number;
  buli_id: number;
  tagok_id: number | null;
  penzugy_megnevezes: string;
  penzugy_osszeg: number;
  penzugy_fenntartas: number;
  penzugy_befizetett: number;
}

export interface Osszesites {
  teljes_koltseg: number;
  teljes_befizetett: number;
  hatralek: number;
}

export interface EtelItal {
  etel_ital_lehetoseg_id: number;
  etel_ital_id: number;
  etel_ital_tipus: string;
  etel_ital_nev: string;
  igen_szavazatok: number;
  sajat_szavazat?: number;
  etel_ital_kivalasztva: number;
}

export type MaradekValasz = 'semmi' | 'keves' | 'fele' | 'sok';

export interface AjanloTetel {
  etel_ital_lehetoseg_id: number;
  etel_ital_nev: string;
  tipus: 'etel' | 'ital';
  egyseg: string;
  fejadag: number;
  szavazatok: number;
  kivalasztva: boolean;
  szamit: boolean;
  alkohol: boolean;
  szorzo: number;
  fore: number;
  ajanlott_min: number | null;
  ajanlott_max: number | null;
  hagyomanyos: number | null;
  maradek_valasz: MaradekValasz | null;
}

export interface Ajanlas {
  letszam: {
    igen: number;
    talan: number;
    nincs_valasz: number;
    talan_arany: number;
    becsult: number;
  };
  tanult_bulik: number;
  tetelek: AjanloTetel[];
}

export interface Vallalas {
  bevasarlas_id: number;
  tagok_id: number;
  bevasarlas_mennyiseg: number;
  bevasarlas_megvette: number;
  felhasznalo_nev: string;
}

export interface BevasarlasTetel {
  etel_ital_lehetoseg_id: number;
  etel_ital_nev: string;
  tipus: 'etel' | 'ital';
  egyseg: string;
  ajanlott_min: number;
  ajanlott_max: number;
  vallalt: number;
  hianyzik_min: number;
  hianyzik_max: number;
  vallalasok: Vallalas[];
}

export interface NaploBejegyzes {
  naplo_id: number;
  muvelet_tipus: string;
  leiras: string;
  datum: string;
  felhasznalo_nev: string | null;
}

export interface ZeneTalalat {
  forras_id: string;
  dal_tipus: 'track' | 'album';
  dal_cim: string;
  dal_eloado: string;
  borito_url: string | null;
  dal_url: string | null;
}

export interface PlaylistDal extends ZeneTalalat {
  dal_id: number;
  buli_id: number;
  tagok_id: number | null;
  hozzaado_nev: string | null;
  hozzaadva: string;
  igen_szavazatok: number;
  sajat_szavazat: number;
}
