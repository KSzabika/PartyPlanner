import { Component, computed, input } from '@angular/core';

const MERET = 25;
// Közép: a logó helye
const LOGO_TOL = 9;
const LOGO_IG = 15;

// Csak díszítés: QR-kódnak látszik, de nem olvasható be.
// Bulinként mindig ugyanaz a minta (a kulcsból számolva).
@Component({
  selector: 'app-disz-qr',
  template: `
    <svg [attr.viewBox]="'0 0 ' + meret + ' ' + meret" role="img" aria-label="PartyPlanner díszkód">
      <defs>
        <linearGradient [attr.id]="'qr-szin-' + kulcs()" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#7c3aed" />
          <stop offset="1" stop-color="#ec4899" />
        </linearGradient>
      </defs>
      <path [attr.d]="modulok()" [attr.fill]="'url(#qr-szin-' + kulcs() + ')'" />
      @for (s of sarkok; track $index) {
        <g [attr.transform]="'translate(' + s[0] + ' ' + s[1] + ')'">
          <rect x="0.5" y="0.5" width="6" height="6" rx="1.8" fill="none" [attr.stroke]="'url(#qr-szin-' + kulcs() + ')'" stroke-width="1" />
          <rect x="2" y="2" width="3" height="3" rx="0.9" fill="#fde047" />
        </g>
      }
      <!-- Logó középen -->
      <rect x="9.4" y="9.4" width="6.2" height="6.2" rx="1.6" [attr.fill]="'url(#qr-szin-' + kulcs() + ')'" />
      <g transform="translate(9.4 9.4) scale(0.097)" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M19.5 15V49.5" stroke-width="7" />
        <path d="M34 15C40.4 15 45 20 45 26C45 32.2 40.2 37 34 37.5C27.8 37 23 32.2 23 26C23 20 27.6 15 34 15Z" stroke-width="7" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { display: block; width: 100%; height: 100%; }
  `,
})
export class DiszQr {
  readonly kulcs = input.required<string>();

  protected readonly meret = MERET;
  protected readonly sarkok = [
    [0, 0],
    [MERET - 7, 0],
    [0, MERET - 7],
  ];

  // Pöttyök SVG útvonalként
  protected readonly modulok = computed(() => {
    const veletlen = mulberry32(hash(this.kulcs()));
    let d = '';
    for (let y = 0; y < MERET; y++) {
      for (let x = 0; x < MERET; x++) {
        if (foglalt(x, y)) continue;
        if (veletlen() < 0.48) d += `M${x + 0.12} ${y + 0.12}h0.76v0.76h-0.76z`;
      }
    }
    return d;
  });
}

// Sarokjelek, elválasztó sáv és logó helye
function foglalt(x: number, y: number): boolean {
  const sarok = (x < 8 && y < 8) || (x >= MERET - 8 && y < 8) || (x < 8 && y >= MERET - 8);
  const logo = x >= LOGO_TOL && x < LOGO_IG + 1 && y >= LOGO_TOL && y < LOGO_IG + 1;
  return sarok || logo;
}

function hash(szoveg: string): number {
  let h = 2166136261;
  for (let i = 0; i < szoveg.length; i++) {
    h ^= szoveg.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(mag: number): () => number {
  return () => {
    mag = (mag + 0x6d2b79f5) | 0;
    let t = Math.imul(mag ^ (mag >>> 15), 1 | mag);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
