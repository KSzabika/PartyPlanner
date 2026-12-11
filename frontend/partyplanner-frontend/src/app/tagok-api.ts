import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';

@Injectable({ providedIn: 'root' })
export class TagokApi {
  private readonly http = inject(HttpClient);

  // Részvétel
  statuszModosit(tagokId: number, statusz: number): Observable<unknown> {
    return this.http
      .put(`${API}/tagok/${tagokId}/statusz`, { tagok_statusz: statusz })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a részvételt.'))));
  }

  // Eltávolítás
  eltavolit(tagokId: number): Observable<unknown> {
    return this.http
      .delete(`${API}/tagok/${tagokId}`)
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült eltávolítani a tagot.'))));
  }

  // Szervező
  szervezo(tagokId: number, szervezo: boolean): Observable<unknown> {
    return this.http
      .put(`${API}/tagok/${tagokId}/szervezo`, { tagok_szervezo: szervezo ? 1 : 0 })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült módosítani a szervezőt.'))));
  }
}
