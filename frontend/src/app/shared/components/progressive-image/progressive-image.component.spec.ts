import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { Component } from '@angular/core';
import { ProgressiveImageComponent } from './progressive-image.component';

@Component({
  standalone: true,
  imports: [ProgressiveImageComponent],
  template: `<app-progressive-image src="https://example.com/img.jpg" alt="Test" />`,
})
class TestHostComponent {}

describe('ProgressiveImageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const progressiveImage = fixture.nativeElement.querySelector('app-progressive-image');
    expect(progressiveImage).toBeTruthy();
  });

  it('never hides the image, so it shows before hydration', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    const image: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(image.getAttribute('src')).toBe('https://example.com/img.jpg');
    expect(image.alt).toBe('Test');
    expect(image.style.opacity).toBe('');
    expect(image.style.filter).toBe('');
  });

  it('loads priority images at once and others lazily', () => {
    const fixture = TestBed.createComponent(ProgressiveImageComponent);
    fixture.componentRef.setInput('src', 'https://example.com/img.jpg');
    fixture.detectChanges();
    const image: HTMLImageElement = fixture.nativeElement.querySelector('img');
    expect(image.getAttribute('loading')).toBe('lazy');

    fixture.componentRef.setInput('priority', true);
    fixture.detectChanges();
    expect(image.getAttribute('loading')).toBe('eager');
    expect(image.getAttribute('fetchpriority')).toBe('high');
  });
});
