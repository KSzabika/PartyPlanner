import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth-store';

// Csak belépve
export const authGuard: CanActivateFn = (route, state) => {
  if (inject(AuthStore).bejelentkezve()) {
    return true;
  }
  return inject(Router).createUrlTree(['/bejelentkezes'], {
    queryParams: { returnUrl: state.url },
  });
};

// Csak kilépve
export const vendegGuard: CanActivateFn = () =>
  inject(AuthStore).bejelentkezve() ? inject(Router).createUrlTree(['/bulik']) : true;
