import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';
import { ZeneTalalat } from './modellek';

@Injectable({ providedIn: 'root' })
export class SzavazasApi {
  private readonly http = inject(HttpClient);

  // Új étel/ital opció
  ujLehetoseg(buliId: number, tipus: 'etel' | 'ital', nev: string, alkohol: string): Observable<unknown> {
    return this.http
      .post(`${API}/etelital/lehetoseg`, {
        buli_id: buliId,
        etel_ital_tipus: tipus,
        etel_ital_nev: nev,
        etel_ital_alkohol: alkohol || null,
      })
      .pipe(
        catchError((hiba: HttpErrorResponse) =>
          throwError(
            () => new Error(hiba.status === 409 ? 'Ez már rajta van a listán.' : 'Nem sikerült hozzáadni az opciót.'),
          ),
        ),
      );
  }

  // Étel/ital szavazat (1 = igen, 0 = visszavonás)
  etelItalSzavazat(lehetosegId: number, tagokId: number, szavazat: number): Observable<unknown> {
    return this.http
      .post(`${API}/etelital/szavazat`, {
        etel_ital_lehetoseg_id: lehetosegId,
        tagok_id: tagokId,
        etel_ital_szavazat: szavazat,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a szavazatot.'))));
  }

  // A házigazda választása: ez lesz a bulin
  kivalasztas(lehetosegId: number, tagokId: number, kivalasztva: boolean): Observable<unknown> {
    return this.http
      .put(`${API}/etelital/lehetoseg/${lehetosegId}/kivalasztas`, {
        tagok_id: tagokId,
        etel_ital_kivalasztva: kivalasztva ? 1 : 0,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a választást.'))));
  }

  // Házigazda: alkoholos-e az ital
  alkohol(lehetosegId: number, fajta: string): Observable<unknown> {
    return this.http
      .put(`${API}/etelital/lehetoseg/${lehetosegId}/alkohol`, { etel_ital_alkohol: fajta || null })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni.'))));
  }

  // Házigazda: opció törlése
  lehetosegTorles(lehetosegId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/etelital/lehetoseg/${lehetosegId}`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült törölni az opciót.'))));
  }

  // ---------- Playlist (Deezer keresés) ----------

  // Keresés a Deezer-en (a backend hívja)
  zeneKereses(szoveg: string): Observable<{ dalok: ZeneTalalat[]; albumok: ZeneTalalat[] }> {
    return this.http
      .get<{ dalok: ZeneTalalat[]; albumok: ZeneTalalat[] }>(`${API}/playlist/kereses`, { params: { q: szoveg } })
      .pipe(
        catchError((hiba: HttpErrorResponse) =>
          throwError(() => new Error(hiba.error?.error ?? 'Nem sikerült a keresés.')),
        ),
      );
  }

  // Dal/album hozzáadása a buli playlistjéhez
  playlistHozzaad(buliId: number, tagokId: number, talalat: ZeneTalalat): Observable<unknown> {
    return this.http.post(`${API}/playlist`, { buli_id: buliId, tagok_id: tagokId, ...talalat }).pipe(
      catchError((hiba: HttpErrorResponse) =>
        throwError(
          () => new Error(hiba.status === 409 ? 'Ez már rajta van a playlisten.' : 'Nem sikerült hozzáadni.'),
        ),
      ),
    );
  }

  // Szavazat kapcsoló (le / vissza)
  playlistSzavazat(dalId: number, tagokId: number): Observable<unknown> {
    return this.http
      .post(`${API}/playlist/szavazat`, { dal_id: dalId, tagok_id: tagokId })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a szavazatot.'))));
  }

  // Törlés (hozzáadó vagy szervező)
  playlistTorles(dalId: number, tagokId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/playlist/${dalId}`, { params: { tagok_id: tagokId } })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült törölni.'))));
  }
}

