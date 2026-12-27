import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from '../api';
import { Bejelentkezett } from './auth-store';

@Injectable({ providedIn: 'root' })
export class FelhasznaloApi {
  private readonly http = inject(HttpClient);

  // Bejelentkezés
  bejelentkezes(email: string, jelszo: string): Observable<Bejelentkezett> {
    return this.http
      .post<Bejelentkezett>(`${API}/felhasznalok/bejelentkezes`, {
        felhasznalo_email: email,
        felhasznalo_jelszo: jelszo,
      })
      .pipe(catchError(hibaKezeles));
  }

  // Profil módosítása
  profil(
    nev: string,
    szin: string,
    avatar: string | null,
    szuletesiDatum: string | null,
  ): Observable<Partial<Bejelentkezett>> {
    return this.http
      .put<Partial<Bejelentkezett>>(`${API}/felhasznalok/en`, {
        felhasznalo_nev: nev,
        felhasznalo_szin: szin,
        felhasznalo_avatar: avatar,
        felhasznalo_szuletesi_datum: szuletesiDatum,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a profilt.'))));
  }

  // Regisztráció
  regisztracio(nev: string, email: string, jelszo: string, szuletesiDatum: string): Observable<Bejelentkezett> {
    return this.http
      .post<Bejelentkezett>(`${API}/felhasznalok/regisztracio`, {
        felhasznalo_nev: nev,
        felhasznalo_email: email,
        felhasznalo_jelszo: jelszo,
        felhasznalo_szuletesi_datum: szuletesiDatum,
      })
      .pipe(catchError(hibaKezeles));
  }
}

// Hibaüzenetek
function hibaKezeles(hiba: HttpErrorResponse) {
  let uzenet = 'Hiba történt, próbáld újra.';
  if (hiba.status === 401) {
    uzenet = 'Hibás e-mail vagy jelszó.';
  } else if (hiba.status === 409) {
    uzenet = 'Ez az e-mail már foglalt.';
  } else if (hiba.status === 400 || hiba.status === 422) {
    uzenet = 'Hibás vagy hiányzó adat.';
  }
  return throwError(() => new Error(uzenet));
}
