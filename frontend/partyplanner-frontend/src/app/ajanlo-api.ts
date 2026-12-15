import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';
import { MaradekValasz } from './modellek';

@Injectable({ providedIn: 'root' })
export class AjanloApi {
  private readonly http = inject(HttpClient);

  // „Maradt?” válasz (null = visszavonás)
  maradek(lehetosegId: number, tagokId: number, valasz: MaradekValasz | null): Observable<unknown> {
    return this.http
      .post(`${API}/ajanlo/maradek`, {
        etel_ital_lehetoseg_id: lehetosegId,
        tagok_id: tagokId,
        maradek_valasz: valasz,
      })
      .pipe(catchError(() => throwError(() => new Error('Nem sikerült menteni a maradékot.'))));
  }
}
