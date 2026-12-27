import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';
import { Buli } from './modellek';

export interface UjBuliValasz extends Buli {
  tagok_id: number;
}

export interface CsatlakozasValasz {
  tagok_id: number;
  buli: Buli;
}

@Injectable({ providedIn: 'root' })
export class BuliApi {
  private readonly http = inject(HttpClient);

  // Új buli
  letrehoz(
    buliNev: string,
    felhasznaloId: number,
    buliDatum: string,
    buliHelyszin: string,
    buliSzin: string,
  ): Observable<UjBuliValasz> {
    return this.http
      .post<UjBuliValasz>(`${API}/buli`, {
        buli_nev: buliNev,
        felhasznalo_id: felhasznaloId,
        buli_datum: buliDatum,
        buli_helyszin: buliHelyszin || null,
        buli_szin: buliSzin,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült létrehozni a bulit.'))));
  }

  // Módosítás
  modosit(
    buliId: number,
    buliNev: string,
    buliDatum: string,
    buliHelyszin: string,
    buliSzin: string,
    felhasznaloId: number,
  ): Observable<unknown> {
    return this.http
      .put(`${API}/buli/${buliId}`, {
        buli_nev: buliNev,
        buli_datum: buliDatum,
        buli_helyszin: buliHelyszin || null,
        buli_szin: buliSzin,
        felhasznalo_id: felhasznaloId,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a változásokat.'))));
  }

  // Törlés
  torol(buliId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/buli/${buliId}`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült törölni a bulit.'))));
  }

  // Egyenlő elosztás
  elosztas(buliId: number, bekapcsolva: boolean): Observable<unknown> {
    return this.http
      .put(`${API}/buli/${buliId}/elosztas`, { buli_egyenlo_elosztas: bekapcsolva ? 1 : 0 })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni az elosztást.'))));
  }

  // Csatlakozás
  csatlakozas(meghivoKod: string, felhasznaloId: number): Observable<CsatlakozasValasz> {
    return this.http
      .post<CsatlakozasValasz>(`${API}/buli/csatlakozas`, {
        meghivo_kod: meghivoKod,
        felhasznalo_id: felhasznaloId,
      })
      .pipe(catchError(csatlakozasHiba));
  }
}

// Hibaüzenetek
function csatlakozasHiba(hiba: HttpErrorResponse) {
  let uzenet = 'Hiba történt, próbáld újra.';
  if (hiba.status === 404) {
    uzenet = 'Érvénytelen meghívókód.';
  } else if (hiba.status === 409) {
    uzenet = 'Ez a buli már lezajlott, nem lehet csatlakozni.';
  } else if (hiba.status === 400) {
    uzenet = 'Már tagja vagy ennek a bulinak.';
  }
  return throwError(() => new Error(uzenet));
}
