import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContactMessageService } from './contact-message.service';
import { LoggerService } from './logger.service';
import { SupabaseClientService } from './supabase-client.service';

describe('ContactMessageService', () => {
  const rpc = vi.fn();
  const form = { name: ' Ana ', email: ' ana@example.com ', message: ' Hello ', website: '' };
  let service: ContactMessageService;

  beforeEach(() => {
    rpc.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: SupabaseClientService, useValue: { client: { rpc } } },
        { provide: LoggerService, useValue: { error: vi.fn() } },
      ],
    });
    service = TestBed.inject(ContactMessageService);
  });

  it('sends the trimmed message through the database function', async () => {
    rpc.mockResolvedValue({ error: null });

    expect(await service.send(form)).toBe('sent');
    expect(rpc).toHaveBeenCalledWith('submit_contact_message', {
      p_name: 'Ana',
      p_email: 'ana@example.com',
      p_message: 'Hello',
      p_website: '',
    });
  });

  it('tells the hourly limit apart from other errors', async () => {
    rpc.mockResolvedValue({ error: { message: 'contact_rate_limited' } });
    expect(await service.send(form)).toBe('limited');

    rpc.mockResolvedValue({ error: { message: 'violates check constraint' } });
    expect(await service.send(form)).toBe('failed');
  });

  it('reports a network failure instead of throwing', async () => {
    rpc.mockRejectedValue(new Error('offline'));
    expect(await service.send(form)).toBe('failed');
  });
});
