import { Component } from '@angular/core';
import { Kezdolap } from './oldalak/kezdolap/kezdolap';

@Component({
  imports: [Kezdolap],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
