import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';
import { Teendo } from './modellek';

@Injectable({ providedIn: 'root' })
export class TeendokApi {
  private readonly http = inject(HttpClient);

  // Új teendő
  letrehoz(
    buliId: number,
    teendoNev: string,
    teendoHatarido: string | null,
    tagokId: number | null,
  ): Observable<Teendo> {
    return this.http
      .post<Teendo>(`${API}/teendok`, {
        buli_id: buliId,
        teendo_nev: teendoNev,
        teendo_hatarido: teendoHatarido,
        tagok_id: tagokId,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült létrehozni a teendőt.'))));
  }

  // Vállalás
  vallal(teendoId: number, tagokId: number): Observable<unknown> {
    return this.http
      .put(`${API}/teendok/${teendoId}/vallalas`, { tagok_id: tagokId })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült, lehet, hogy közben más már elvállalta.'))));
  }

  // Mégsem vállalom
  lemond(teendoId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/teendok/${teendoId}/vallalas`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült visszavonni a vállalást.'))));
  }

  // Kiosztás (csak a szervező; null = újra szabad)
  kioszt(teendoId: number, tagokId: number | null): Observable<unknown> {
    return this.http
      .put(`${API}/teendok/${teendoId}/felelos`, { tagok_id: tagokId })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült kiosztani a teendőt.'))));
  }

  // Kész / nem kész
  statuszModosit(teendoId: number, statusz: number): Observable<unknown> {
    return this.http
      .put(`${API}/teendok/${teendoId}/statusz`, { teendo_statusz: statusz })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült módosítani a teendőt.'))));
  }

  // Törlés
  torol(teendoId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/teendok/${teendoId}`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült törölni a teendőt.'))));
  }
}
