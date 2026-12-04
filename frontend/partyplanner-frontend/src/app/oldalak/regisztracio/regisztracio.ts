import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, email, minLength, validate } from '@angular/forms/signals';
import { AuthStore } from '../../auth/auth-store';
import { FelhasznaloApi } from '../../auth/felhasznalo-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';

interface RegisztracioAdatok {
  nev: string;
  email: string;
  jelszo: string;
  jelszoUjra: string;
}

@Component({
  imports: [FormField, FormRoot, RouterLink, Fejlec],
  selector: 'app-regisztracio',
  templateUrl: './regisztracio.html',
  styleUrl: './regisztracio.css',
})
export class Regisztracio {
  private readonly api = inject(FelhasznaloApi);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly modell = signal<RegisztracioAdatok>({
    nev: '',
    email: '',
    jelszo: '',
    jelszoUjra: '',
  });

  // Űrlap
  protected readonly regForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A felhasználónév kötelező.' });
      minLength(path.nev, 3, { message: 'Legalább 3 karakter legyen.' });
      required(path.email, { message: 'Az e-mail-cím kötelező.' });
      email(path.email, { message: 'Ez nem érvényes e-mail-cím.' });
      required(path.jelszo, { message: 'A jelszó kötelező.' });
      minLength(path.jelszo, 6, { message: 'A jelszó legalább 6 karakter legyen.' });
      // Jelszó egyezés
      validate(path.jelszoUjra, ({ value, valueOf }) =>
        value() === valueOf(path.jelszo) ? null : { kind: 'elteres', message: 'A két jelszó nem egyezik.' },
      );
    },
    {
      // Beküldés
      submission: {
        action: async (f) => {
          const adatok = f().value();
          try {
            const uj = await firstValueFrom(
              this.api.regisztracio(adatok.nev.trim(), adatok.email.trim(), adatok.jelszo),
            );
            this.authStore.belep({
              felhasznalo_id: uj.felhasznalo_id,
              felhasznalo_nev: uj.felhasznalo_nev,
              felhasznalo_email: uj.felhasznalo_email,
            });
            await this.router.navigateByUrl('/bulik');
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.email };
          }
        },
      },
    },
  );
}
