import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Buli } from '../../modellek';
import { vegpontok } from '../../api';
import { Fejlec } from '../../komponensek/fejlec/fejlec';

interface Ful {
  utvonal: string;
  cim: string;
}

@Component({
  imports: [Fejlec, RouterLink, RouterLinkActive, RouterOutlet, DatePipe],
  selector: 'app-buli',
  templateUrl: './buli.html',
  styleUrl: './buli.css',
})
export class BuliOldal {
  readonly id = input.required<string>();

  // GET
  protected readonly buli = httpResource<Buli>(() => vegpontok.buli(this.id()));

  protected readonly fulek: Ful[] = [
    { utvonal: 'attekintes', cim: 'Áttekintés' },
    { utvonal: 'resztvevok', cim: 'Résztvevők' },
    { utvonal: 'teendok', cim: 'Teendők' },
    { utvonal: 'koltsegvetes', cim: 'Költségvetés' },
    { utvonal: 'szavazas', cim: 'Szavazás' },
    { utvonal: 'playlist', cim: 'Playlist' },
  ];
}
