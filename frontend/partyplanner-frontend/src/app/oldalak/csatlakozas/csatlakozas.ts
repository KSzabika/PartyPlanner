import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { form, FormField, FormRoot, required, minLength, maxLength } from '@angular/forms/signals';
import { AuthStore } from '../../auth/auth-store';
import { BuliApi } from '../../buli-api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';
import { mentesTorles, mentettModell } from '../../segedek';

interface CsatlakozasAdatok {
  kod: string;
}

@Component({
  imports: [FormField, FormRoot, RouterLink, Fejlec],
  selector: 'app-csatlakozas',
  templateUrl: './csatlakozas.html',
  styleUrl: './csatlakozas.css',
})
export class Csatlakozas {
  private readonly api = inject(BuliApi);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  // Frissítéskor megmarad
  protected readonly modell = mentettModell<CsatlakozasAdatok>('csatlakozas-urlap', { kod: '' });

  // Űrlap
  protected readonly kodForm = form(
    this.modell,
    (path) => {
      required(path.kod, { message: 'A meghívókód kötelező.' });
      minLength(path.kod, 8, { message: 'A kód 8 karakter.' });
      maxLength(path.kod, 8, { message: 'A kód 8 karakter.' });
    },
    {
      // Beküldés
      submission: {
        action: async (f) => {
          const felhasznalo = this.authStore.felhasznalo();
          if (!felhasznalo) return null;
          // Nagybetűs kód
          const kod = f().value().kod.trim().toUpperCase();
          try {
            const valasz = await firstValueFrom(this.api.csatlakozas(kod, felhasznalo.felhasznalo_id));
            mentesTorles('csatlakozas-urlap');
            await this.router.navigate(['/buli', valasz.buli.buli_id]);
            return null;
          } catch (hiba) {
            return { kind: 'server', message: (hiba as Error).message, fieldTree: f.kod };
          }
        },
      },
    },
  );
}
