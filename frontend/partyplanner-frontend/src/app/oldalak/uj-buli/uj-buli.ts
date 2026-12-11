import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { AuthStore } from '../../auth/auth-store';
import { BuliApi } from '../../buli-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { mentesTorles, mentettModell } from '../../segedek';

interface UjBuliAdatok {
  nev: string;
  datum: string;
  helyszin: string;
}

@Component({
  imports: [FormField, FormRoot, RouterLink, Fejlec],
  selector: 'app-uj-buli',
  templateUrl: './uj-buli.html',
})
export class UjBuli {
  private readonly api = inject(BuliApi);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  // Frissítéskor megmarad
  protected readonly modell = mentettModell<UjBuliAdatok>('uj-buli-urlap', { nev: '', datum: '', helyszin: '' });

  // Űrlap
  protected readonly buliForm = form(
    this.modell,
    (path) => {
      required(path.nev, { message: 'A buli neve kötelező.' });
      required(path.datum, { message: 'A dátum kötelező.' });
    },
    {
      // Beküldés
      submission: {
        action: async (f) => {
          const adatok = f().value();
          const felhasznalo = this.authStore.felhasznalo();
          if (!felhasznalo) return null;
          try {
            const uj = await firstValueFrom(
              this.api.letrehoz(
                adatok.nev.trim(),
                felhasznalo.felhasznalo_id,
                adatok.datum,
                adatok.helyszin.trim(),
              ),
            );
            mentesTorles('uj-buli-urlap');
            await this.router.navigate(['/buli', uj.buli_id]);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.nev };
          }
        },
      },
    },
  );
}
