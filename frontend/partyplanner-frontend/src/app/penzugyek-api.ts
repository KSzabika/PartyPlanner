import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';

@Injectable({ providedIn: 'root' })
export class PenzugyekApi {
  private readonly http = inject(HttpClient);

  // Új kiadás
  letrehoz(
    buliId: number,
    tagokId: number | null,
    megnevezes: string,
    osszeg: number,
    befizetett: number,
  ): Observable<unknown> {
    return this.http
      .post(`${API}/penzugyek`, {
        buli_id: buliId,
        tagok_id: tagokId,
        penzugy_megnevezes: megnevezes,
        penzugy_osszeg: osszeg,
        penzugy_befizetett: befizetett,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült rögzíteni a kiadást.'))));
  }

  // Szerkesztés
  modosit(penzugyId: number, megnevezes: string, osszeg: number, tagokId: number | null): Observable<unknown> {
    return this.http
      .put(`${API}/penzugyek/${penzugyId}`, {
        penzugy_megnevezes: megnevezes,
        penzugy_osszeg: osszeg,
        tagok_id: tagokId,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a kiadást.'))));
  }

  // Vállalás
  vallal(penzugyId: number, tagokId: number): Observable<unknown> {
    return this.http
      .put(`${API}/penzugyek/${penzugyId}/vallalas`, { tagok_id: tagokId })
      .pipe(catchError(() => throwError(() => new Error('Ezt a kiadást már valaki vállalta.'))));
  }

  // Mégsem vállalom
  lemond(penzugyId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/penzugyek/${penzugyId}/vallalas`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült visszavonni a vállalást.'))));
  }

  // Befizetés
  befizetes(penzugyId: number, befizetett: number): Observable<unknown> {
    return this.http
      .put(`${API}/penzugyek/${penzugyId}/befizetes`, { penzugy_befizetett: befizetett })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült rögzíteni a befizetést.'))));
  }

  // Törlés
  torol(penzugyId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/penzugyek/${penzugyId}`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült törölni a kiadást.'))));
  }
}
