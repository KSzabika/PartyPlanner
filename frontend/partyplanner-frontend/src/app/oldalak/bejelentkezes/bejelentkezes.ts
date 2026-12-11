import { Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, email } from '@angular/forms/signals';
import { AuthStore } from '../../auth/auth-store';
import { FelhasznaloApi } from '../../auth/felhasznalo-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { mentesTorles, mentettModell } from '../../segedek';

interface BelepesAdatok {
  email: string;
  jelszo: string;
}

@Component({
  imports: [FormField, FormRoot, RouterLink, Fejlec],
  selector: 'app-bejelentkezes',
  templateUrl: './bejelentkezes.html',
  styleUrl: './bejelentkezes.css',
})
export class Bejelentkezes {
  private readonly api = inject(FelhasznaloApi);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();

  protected readonly jelszoLatszik = signal(false);

  // Frissítéskor megmarad
  protected readonly modell = mentettModell<BelepesAdatok>('belepes-urlap', { email: '', jelszo: '' }, ['jelszo']);

  // Űrlap
  protected readonly belepesForm = form(
    this.modell,
    (path) => {
      required(path.email, { message: 'Az e-mail-cím kötelező.' });
      email(path.email, { message: 'Ez nem érvényes e-mail-cím.' });
      required(path.jelszo, { message: 'A jelszó kötelező.' });
    },
    {
      // Beküldés
      submission: {
        action: async (f) => {
          const adatok = f().value();
          try {
            const felhasznalo = await firstValueFrom(this.api.bejelentkezes(adatok.email, adatok.jelszo));
            this.authStore.belep(felhasznalo);
            mentesTorles('belepes-urlap');
            await this.router.navigateByUrl(this.returnUrl() || '/bulik');
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.jelszo };
          }
        },
      },
    },
  );
}
