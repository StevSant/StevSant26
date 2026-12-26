import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageListComponent } from './message-list.component';
import { CrudService } from '@core/services/crud.service';
import { LoggerService } from '@core/services/logger.service';
import { TranslateService } from '@core/services/translate.service';

describe('MessageListComponent', () => {
  const range = vi.fn();
  const remove = vi.fn();
  const message = {
    id: 7,
    sender_name: 'Ana',
    sender_email: 'ana@example.com',
    message: '<b>Hello</b>',
    notified_at: null,
    created_at: '2026-12-26T12:00:00Z',
  };

  beforeEach(() => {
    range.mockReset().mockResolvedValue({ data: [message], count: 1, error: null });
    remove.mockReset().mockResolvedValue({ error: null });
    TestBed.configureTestingModule({
      imports: [MessageListComponent],
      providers: [
        {
          provide: CrudService,
          useValue: {
            from: () => ({ select: () => ({ order: () => ({ range }) }) }),
            delete: remove,
          },
        },
        { provide: LoggerService, useValue: { error: vi.fn() } },
        {
          provide: TranslateService,
          useValue: { instant: (key: string) => key, version: () => 0, currentLang: () => 'en' },
        },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(MessageListComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('shows messages as plain text and marks the ones that were not emailed', async () => {
    const element: HTMLElement = (await render()).nativeElement;

    expect(element.textContent).toContain('<b>Hello</b>');
    expect(element.textContent).toContain('messages.notEmailed');
    expect(element.querySelector('a[href="mailto:ana%40example.com"]')).not.toBeNull();
  });

  it('does not let an address add fields to the reply', async () => {
    const component = (await render()).componentInstance;
    const link = component.replyLink({ ...message, sender_email: 'a@b.co?bcc=x@y.co' });

    expect(link).not.toContain('?');
  });

  it('deletes only after a message was chosen', async () => {
    const component = (await render()).componentInstance;
    await component.deleteMessage();
    expect(remove).not.toHaveBeenCalled();

    component.confirmDelete(message);
    await component.deleteMessage();
    expect(remove).toHaveBeenCalledExactlyOnceWith('contact_message', 7);
  });

  it('shows an error when loading fails', async () => {
    range.mockResolvedValue({ data: null, count: null, error: { message: 'denied' } });
    const fixture = await render();

    expect(fixture.componentInstance.error()).toBe(true);
  });
});
