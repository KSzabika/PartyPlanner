import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Kezdolap } from './kezdolap';

describe('Kezdolap', () => {
  let fixture: ComponentFixture<Kezdolap>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Kezdolap],
      providers: [provideRouter([])], // a routerLink miatt kell
    }).compileComponents();

    fixture = TestBed.createComponent(Kezdolap);
    await fixture.whenStable();
  });

  it('létrejön', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('látszik a cím és a regisztráció gomb', () => {
    const oldal = fixture.nativeElement as HTMLElement;
    expect(oldal.querySelector('h1')?.textContent).toContain('Szervezz bulit');
    expect(oldal.querySelector('.gombok')?.textContent).toContain('Regisztráció');
  });
});
