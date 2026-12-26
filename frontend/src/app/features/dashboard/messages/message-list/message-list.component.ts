import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { ContactMessage } from '@core/models';
import { CrudService } from '@core/services/crud.service';
import { LoggerService } from '@core/services/logger.service';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { DashboardListErrorComponent } from '@shared/components/dashboard-list-error/dashboard-list-error.component';
import { DashboardListSkeletonComponent } from '@shared/components/dashboard-list-skeleton/dashboard-list-skeleton.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';

/** Messages from the public contact form, newest first. */
@Component({
  selector: 'app-message-list',
  standalone: true,
  imports: [
    DatePipe,
    MatIcon,
    ConfirmDialogComponent,
    DashboardListErrorComponent,
    DashboardListSkeletonComponent,
    PaginationComponent,
    TranslatePipe,
  ],
  templateUrl: './message-list.component.html',
})
export class MessageListComponent implements OnInit {
  private crud = inject(CrudService);
  private logger = inject(LoggerService);

  private confirmDialog = viewChild.required<ConfirmDialogComponent>('confirmDialog');
  private pendingDelete: ContactMessage | null = null;

  readonly pageSize = 10;
  loading = signal(true);
  error = signal(false);
  messages = signal<ContactMessage[]>([]);
  total = signal(0);
  currentPage = signal(1);

  ngOnInit(): Promise<void> {
    return this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const start = (this.currentPage() - 1) * this.pageSize;
      const { data, count, error } = await this.crud
        .from('contact_message')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(start, start + this.pageSize - 1);
      if (error) throw error;
      this.messages.set((data ?? []) as ContactMessage[]);
      this.total.set(count ?? 0);
    } catch (err) {
      this.logger.error('Error loading messages:', err);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  /** Encoded so an address can only ever fill in the recipient. */
  replyLink(message: ContactMessage): string {
    return `mailto:${encodeURIComponent(message.sender_email)}`;
  }

  goToPage(page: number): Promise<void> {
    this.currentPage.set(page);
    return this.load();
  }

  confirmDelete(message: ContactMessage): void {
    this.pendingDelete = message;
    this.confirmDialog().open();
  }

  async deleteMessage(): Promise<void> {
    if (!this.pendingDelete) return;
    const { error } = await this.crud.delete('contact_message', this.pendingDelete.id);
    this.pendingDelete = null;
    if (error) {
      this.logger.error('Error deleting message:', error);
      this.error.set(true);
      return;
    }
    if (this.messages().length === 1 && this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
    }
    await this.load();
  }
}
