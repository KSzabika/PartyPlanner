import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API } from '../api';
import { AuthStore } from './auth-store';

// Minden saját API-kéréshez csatolja a tokent; lejárt tokennél kiléptet
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const token = authStore.token();

  if (!token || !req.url.startsWith(API)) {
    return next(req);
  }

  // a kérés megváltoztathatatlan, ezért klónozzuk
  const authReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  return next(authReq).pipe(
    catchError((hiba: HttpErrorResponse) => {
      if (hiba.status === 401 && authStore.bejelentkezve()) {
        authStore.kilep();
        router.navigate(['/bejelentkezes'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => hiba);
    }),
  );
};
