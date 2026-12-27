import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { API } from './api';
import { KerdoivBekuldes } from './modellek';

@Injectable({ providedIn: 'root' })
export class KerdoivApi {
  private readonly http = inject(HttpClient);

  // Válaszok mentése (újra beküldve felülírja a korábbit)
  mentes(buliId: number, valaszok: KerdoivBekuldes): Observable<unknown> {
    return this.http.post(`${API}/kerdoiv/buli/${buliId}`, valaszok).pipe(
      catchError((hiba: HttpErrorResponse) =>
        throwError(
          () =>
            new Error(
              hiba.status === 400 ? 'Valamelyik válasz hiányzik vagy hibás.' : 'Nem sikerült menteni a kérdőívet.',
            ),
        ),
      ),
    );
  }
}
