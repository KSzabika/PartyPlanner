import { Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../auth/auth-store';
import { monogram } from '../../segedek';

@Component({
  imports: [RouterLink],
  selector: 'app-fejlec',
  templateUrl: './fejlec.html',
  styleUrl: './fejlec.css',
})
export class Fejlec {
  readonly meghivoKod = input<string>();

  protected readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly monogram = monogram;

  protected readonly masolva = signal(false);

  // Kód másolása
  protected async masol(): Promise<void> {
    const kod = this.meghivoKod();
    if (!kod) return;
    try {
      await navigator.clipboard.writeText(kod);
      this.masolva.set(true);
    } catch {
      this.masolva.set(false);
    }
  }

  // Téma váltása (sötét / világos)
  protected readonly tema = signal(document.documentElement.dataset['tema'] ?? 'sotet');

  protected temaValt(): void {
    const uj = this.tema() === 'sotet' ? 'vilagos' : 'sotet';
    this.tema.set(uj);
    document.documentElement.dataset['tema'] = uj;
    localStorage.setItem('tema', uj);
  }

  // Kilépés
  protected kilep(): void {
    this.authStore.kilep();
    this.router.navigateByUrl('/');
  }
}
