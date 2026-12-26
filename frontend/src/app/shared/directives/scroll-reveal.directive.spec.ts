import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollRevealDirective } from './scroll-reveal.directive';

@Component({
  standalone: true,
  imports: [ScrollRevealDirective],
  template: `<p appScrollReveal>Content</p>`,
})
class HostComponent {}

let notify: (isIntersecting: boolean) => void;

class FakeIntersectionObserver {
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    notify = (isIntersecting) => callback([{ isIntersecting }]);
  }
}

function render(top: number, prefersReducedMotion = false): HTMLElement {
  vi.stubGlobal('matchMedia', () => ({ matches: prefersReducedMotion }));
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  TestBed.tick();
  return fixture.nativeElement.querySelector('p');
}

describe('ScrollRevealDirective', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('never hides content that is already on screen', () => {
    expect(render(10).className).toBe('');
  });

  it('never hides content when reduced motion is preferred', () => {
    expect(render(5000, true).className).toBe('');
  });

  it('hides content below the fold, reveals it, then removes its classes', () => {
    const element = render(5000);
    expect(element.classList).toContain('scroll-reveal');

    notify(true);
    expect(element.classList).toContain('scroll-reveal--visible');

    vi.advanceTimersByTime(1000);
    expect(element.className).toBe('');
  });
});
