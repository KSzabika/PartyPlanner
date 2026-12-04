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
}

export interface Kiadas {
  penzugy_id: number;
  buli_id: number;
  tagok_id: number;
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
}

export interface Zene {
  zene_lehetoseg_id: number;
  zene_id: number;
  zene_mufaj_neve: string;
  igen_szavazatok: number;
}

export interface NaploBejegyzes {
  naplo_id: number;
  muvelet_tipus: string;
  leiras: string;
  datum: string;
  felhasznalo_nev: string | null;
}
