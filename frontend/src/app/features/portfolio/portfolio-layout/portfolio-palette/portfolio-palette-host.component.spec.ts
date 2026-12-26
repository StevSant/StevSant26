import { Component } from '@angular/core';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { RouterOutlet, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { PaletteState } from './palette-state.service';
import { PortfolioPaletteHostComponent } from './portfolio-palette-host.component';

@Component({ template: '' })
class BlankPageComponent {}

@Component({
  imports: [RouterOutlet, PortfolioPaletteHostComponent],
  template: '<router-outlet /><app-portfolio-palette-host />',
})
class PortfolioShellComponent {}

describe('PortfolioPaletteHostComponent', () => {
  let harness: RouterTestingHarness;
  let state: PaletteState;

  function pressShortcut(): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(event);
    return event;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      // Only the shortcut is under test, so the dialog itself is never loaded.
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        provideRouter([
          { path: 'login', component: BlankPageComponent },
          { path: 'dashboard', component: BlankPageComponent },
          {
            path: 'portfolio',
            component: PortfolioShellComponent,
            children: [{ path: 'projects', component: BlankPageComponent }],
          },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    state = TestBed.inject(PaletteState);
  });

  it('toggles on portfolio pages and keeps the browser from using the shortcut', async () => {
    await harness.navigateByUrl('/portfolio/projects');
    expect(pressShortcut().defaultPrevented).toBe(true);
    expect(state.isOpen()).toBe(true);
    pressShortcut();
    expect(state.isOpen()).toBe(false);
  });

  it.each(['/dashboard', '/login'])('ignores the shortcut on %s', async (url) => {
    await harness.navigateByUrl('/portfolio');
    await harness.navigateByUrl(url);
    expect(pressShortcut().defaultPrevented).toBe(false);
    expect(state.isOpen()).toBe(false);
  });
});
