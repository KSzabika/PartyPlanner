import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';

@Injectable({ providedIn: 'root' })
export class BevasarlasApi {
  private readonly http = inject(HttpClient);

  // Vállalás: „Én hozok 2 l kólát”
  vallal(lehetosegId: number, tagokId: number, mennyiseg: number): Observable<unknown> {
    return this.http
      .post(`${API}/bevasarlas`, {
        etel_ital_lehetoseg_id: lehetosegId,
        tagok_id: tagokId,
        bevasarlas_mennyiseg: mennyiseg,
      })
      .pipe(
        catchError((hiba: HttpErrorResponse) =>
          throwError(
            () =>
              new Error(
                hiba.status === 403
                  ? 'Alkoholt csak 18 év felett lehet vállalni. Ha hiányzik a születési dátumod, a profilodban pótolhatod.'
                  : 'Nem sikerült a vállalás. Lehet, hogy közben más vállalta, frissítsd az oldalt.',
              ),
          ),
        ),
      );
  }

  // Megvettem / mégsem
  megvette(vallalasId: number, tagokId: number, megvette: boolean): Observable<unknown> {
    return this.http
      .put(`${API}/bevasarlas/${vallalasId}/megvette`, {
        tagok_id: tagokId,
        bevasarlas_megvette: megvette ? 1 : 0,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni.'))));
  }

  // Visszavonás
  visszavon(vallalasId: number, tagokId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/bevasarlas/${vallalasId}`, { params: { tagok_id: tagokId } })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült visszavonni a vállalást.'))));
  }
}
