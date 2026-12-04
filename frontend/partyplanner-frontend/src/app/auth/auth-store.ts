import { Injectable, computed, signal } from '@angular/core';

export interface Bejelentkezett {
  felhasznalo_id: number;
  felhasznalo_nev: string;
  felhasznalo_email: string;
}

const KULCS = 'partyplanner-felhasznalo';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly _felhasznalo = signal<Bejelentkezett | null>(betolt());

  readonly felhasznalo = this._felhasznalo.asReadonly();

  readonly bejelentkezve = computed(() => this._felhasznalo() !== null);

  // Belépés
  belep(felhasznalo: Bejelentkezett): void {
    this._felhasznalo.set(felhasznalo);
    try {
      localStorage.setItem(KULCS, JSON.stringify(felhasznalo));
    } catch {
    }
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
    return szoveg ? (JSON.parse(szoveg) as Bejelentkezett) : null;
  } catch {
    return null;
  }
}
