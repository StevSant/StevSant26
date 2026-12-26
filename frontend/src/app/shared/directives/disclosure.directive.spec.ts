import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DisclosureDirective } from './disclosure.directive';

@Component({
  imports: [DisclosureDirective],
  template: `
    <div appDisclosure #menu="appDisclosure">
      <button
        id="trigger"
        [attr.aria-controls]="menu.panelId"
        [attr.aria-expanded]="menu.isOpen()"
        (click)="menu.toggle()"
      >
        Menu
      </button>
      <div [id]="menu.panelId" [hidden]="!menu.isOpen()">
        <button id="first">First</button>
        <button id="last">Last</button>
      </div>
    </div>
    <button id="outside">Outside</button>
  `,
})
class HostComponent {}

describe('DisclosureDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  const get = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const isOpen = () => get('trigger').getAttribute('aria-expanded') === 'true';

  function press(key: string): void {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    get('trigger').focus();
    get('trigger').click();
    fixture.detectChanges();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('moves through the panel with the arrows, Home and End', () => {
    expect(isOpen()).toBe(true);
    press('ArrowDown');
    expect(document.activeElement).toBe(get('first'));
    press('ArrowUp');
    expect(document.activeElement).toBe(get('last'));
    press('Home');
    expect(document.activeElement).toBe(get('first'));
    press('End');
    expect(document.activeElement).toBe(get('last'));
  });

  it('closes on Escape and returns focus to the trigger', () => {
    press('ArrowDown');
    press('Escape');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(get('trigger'));
  });

  it('closes when focus or a click goes elsewhere', () => {
    get('outside').focus();
    fixture.detectChanges();
    expect(isOpen()).toBe(false);

    get('trigger').click();
    fixture.detectChanges();
    get('outside').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(isOpen()).toBe(false);
  });
});
