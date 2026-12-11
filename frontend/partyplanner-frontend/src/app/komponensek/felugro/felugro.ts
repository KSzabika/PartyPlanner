import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-felugro',
  templateUrl: './felugro.html',
  styleUrl: './felugro.css',
  host: { '(document:keydown.escape)': 'bezar.emit()' },
})
export class Felugro {
  readonly cim = input.required<string>();

  readonly bezar = output<void>();
}
