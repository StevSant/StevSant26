import { Injectable, inject } from '@angular/core';
import { ContactMessageFormData } from '@core/models';
import { LoggerService } from './logger.service';
import { SupabaseClientService } from './supabase-client.service';

export type ContactMessageResult = 'sent' | 'limited' | 'failed';

/** Sends the public contact form. The database stores the message and emails the owner. */
@Injectable({ providedIn: 'root' })
export class ContactMessageService {
  private client = inject(SupabaseClientService);
  private logger = inject(LoggerService);

  async send(form: ContactMessageFormData): Promise<ContactMessageResult> {
    try {
      const { error } = await this.client.client.rpc('submit_contact_message', {
        p_name: form.name.trim(),
        p_email: form.email.trim(),
        p_message: form.message.trim(),
        p_website: form.website,
      });
      if (!error) return 'sent';
      if (error.message.includes('contact_rate_limited')) return 'limited';
      this.logger.error('Error sending contact message:', error.message);
    } catch (err) {
      this.logger.error('Error sending contact message:', err);
    }
    return 'failed';
  }
}
