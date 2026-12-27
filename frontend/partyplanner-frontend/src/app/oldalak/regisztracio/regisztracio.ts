import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, email, minLength, validate, maxLength } from '@angular/forms/signals';
import { AuthStore } from '../../auth/auth-store';
import { FelhasznaloApi } from '../../auth/felhasznalo-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { mentesTorles, mentettModell } from '../../segedek';

interface RegisztracioAdatok {
  nev: string;
  email: string;
  szuletesiDatum: string;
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

  // Frissítéskor megmarad
  protected readonly modell = mentettModell<RegisztracioAdatok>(
    'regisztracio-urlap',
    { nev: '', email: '', szuletesiDatum: '', jelszo: '', jelszoUjra: '' },
    ['jelszo', 'jelszoUjra'],
  );

  // Űrlap
  protected readonly regForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A felhasználónév kötelező.' });
      minLength(path.nev, 3, { message: 'Legalább 3 karakter legyen.' });
      required(path.email, { message: 'Az e-mail-cím kötelező.' });
      email(path.email, { message: 'Ez nem érvényes e-mail-cím.' });
      required(path.szuletesiDatum, { message: 'A születési dátum kötelező.' });
      // Nem jövőbeli
      validate(path.szuletesiDatum, ({ value }) =>
        value() && new Date(value()) > new Date()
          ? { kind: 'jovobeli', message: 'A születési dátum nem lehet a jövőben.' }
          : null,
      );
      required(path.jelszo, { message: 'A jelszó kötelező.' });
      maxLength(path.jelszo, 72, { message: 'A jelszó legfeljebb 72 karakter lehet.' });
      maxLength(path.nev, 50, { message: 'Legfeljebb 50 karakter lehet.' });
      minLength(path.jelszo, 8, { message: 'A jelszó legalább 8 karakter legyen.' });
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
              this.api.regisztracio(adatok.nev.trim(), adatok.email.trim(), adatok.jelszo, adatok.szuletesiDatum),
            );
            this.authStore.belep({
              felhasznalo_id: uj.felhasznalo_id,
              felhasznalo_nev: uj.felhasznalo_nev,
              felhasznalo_email: uj.felhasznalo_email,
              token: uj.token,
            });
            mentesTorles('regisztracio-urlap');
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
