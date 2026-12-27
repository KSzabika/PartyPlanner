import { Injectable, computed, signal } from '@angular/core';

export interface Bejelentkezett {
  felhasznalo_id: number;
  felhasznalo_nev: string;
  felhasznalo_email: string;
  felhasznalo_szin?: string | null;
  felhasznalo_avatar?: string | null;
  token: string;
}

const KULCS = 'partyplanner-felhasznalo';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _felhasznalo = signal<Bejelentkezett | null>(betolt());

  readonly felhasznalo = this._felhasznalo.asReadonly();

  readonly token = computed(() => this._felhasznalo()?.token ?? null);

  readonly bejelentkezve = computed(() => this._felhasznalo() !== null);

  // Belépés
  belep(felhasznalo: Bejelentkezett): void {
    this._felhasznalo.set(felhasznalo);
    try {
      localStorage.setItem(KULCS, JSON.stringify(felhasznalo));
    } catch {
    }
  }

  // Profil módosítása után: a név, a kép és a szín frissül, a token marad
  frissit(valtozas: Partial<Bejelentkezett>): void {
    const f = this._felhasznalo();
    if (f) this.belep({ ...f, ...valtozas });
  }

  // Kilépés
  kilep(): void {
    this._felhasznalo.set(null);
    try {
      localStorage.removeItem(KULCS);
    } catch {
    }
  }
}

function betolt(): Bejelentkezett | null {
  try {
    const szoveg = localStorage.getItem(KULCS);
    const mentett = szoveg ? (JSON.parse(szoveg) as Bejelentkezett) : null;
    // token nélküli (régi) belépés nem érvényes
    return mentett?.token ? mentett : null;
  } catch {
    return null;
  }
}
