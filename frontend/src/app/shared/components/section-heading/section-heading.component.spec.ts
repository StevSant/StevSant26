import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { SectionHeadingComponent } from './section-heading.component';

function render(inputs: Record<string, unknown>): HTMLElement {
  const fixture = TestBed.createComponent(SectionHeadingComponent);
  Object.entries(inputs).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
  fixture.detectChanges();
  return fixture.nativeElement;
}

describe('SectionHeadingComponent', () => {
  it('renders an h2 without a subheading by default', () => {
    const element = render({ heading: 'Projects' });
    expect(element.querySelector('h2')?.textContent.trim()).toBe('Projects');
    expect(element.querySelector('h1')).toBeNull();
    expect(element.querySelector('p')).toBeNull();
  });

  it('renders an h1 and the subheading when asked to', () => {
    const element = render({ heading: 'Skills', subheading: 'What I use', level: 1 });
    expect(element.querySelector('h1')?.textContent).toBe('Skills');
    expect(element.querySelector('p')?.textContent).toBe('What I use');
  });
});
