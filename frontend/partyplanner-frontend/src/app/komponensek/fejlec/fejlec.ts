import { Component, inject, input } from '@angular/core';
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

  // Kilépés
  protected kilep(): void {
    this.authStore.kilep();
    this.router.navigateByUrl('/');
  }
}
