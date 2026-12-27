import { Component, model } from '@angular/core';
import { BULI_SZINEK } from '../../segedek';

// A buli jegyének színe: új bulinál és szerkesztésnél
@Component({
  selector: 'app-szin-valaszto',
  templateUrl: './szin-valaszto.html',
  styleUrl: './szin-valaszto.css',
})
export class SzinValaszto {
  readonly szin = model.required<string>();

  protected readonly szinek = BULI_SZINEK;
}
