import { Component, OnInit, signal, viewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { TranslateService } from '@core/services/translate.service';
import { Competition, CompetitionTranslation, Image } from '@core/models';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import {
  DashboardFilterComponent,
  DashboardFilterOption,
} from '@shared/components/dashboard-filter/dashboard-filter.component';
import { CompetitionItemComponent } from './competition-item/competition-item.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { LoggerService } from '@core/services/logger.service';
import { CrudService, TranslationDataService } from '@core/services';
import { MatIcon } from '@angular/material/icon';
import { DashboardListSkeletonComponent } from '@shared/components/dashboard-list-skeleton/dashboard-list-skeleton.component';
import { DashboardListErrorComponent } from '@shared/components/dashboard-list-error/dashboard-list-error.component';

@Component({
  selector: 'app-competition-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DragDropModule,
    ConfirmDialogComponent,
    TranslatePipe,
    DashboardFilterComponent,
    CompetitionItemComponent,
    MatIcon,
    PaginationComponent,
    DashboardListSkeletonComponent,
    DashboardListErrorComponent,
  ],
  templateUrl: './competition-list.component.html',
})
export class CompetitionListComponent implements OnInit {
  private translationDataService = inject(TranslationDataService);
  private crudService = inject(CrudService);
  private translateService = inject(TranslateService);
  private logger = inject(LoggerService);

  confirmDialog = viewChild.required<ConfirmDialogComponent>('confirmDialog');
  loading = signal(true);
  error = signal(false);
  showArchived = signal(false);
  items = signal<Competition[]>([]);
  itemToDelete: Competition | null = null;
  imageMap = new Map<number, string>();

  // Pagination
  currentPage = signal(1);
  pageSize = 10;

  // Filter state
  searchText = signal('');
  selectedOrganizer = signal('');
  organizerFilterOptions = signal<DashboardFilterOption[]>([]);

  async ngOnInit(): Promise<void> {
    await this.loadItems();
  }

  async loadItems(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const { data, error } = await this.translationDataService.getAllWithTranslations<Competition>(
        'competitions',
        'competitions_translation',
        'position',
        true,
      );
      if (error) throw error;
      this.items.set(data || []);
      this.clampPage();
      this.buildOrganizerOptions(data || []);
      await this.loadImages(data || []);
    } catch (err) {
      this.logger.error('Error loading competitions:', err);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Get the translated name for a competition
   */
  private async loadImages(items: Competition[]): Promise<void> {
    if (items.length === 0) return;
    const ids = items.map((i) => i.id);
    const { data } = await this.crudService
      .from('image')
      .select('*')
      .eq('source_type', 'competition')
      .in('source_id', ids)
      .eq('is_archived', false)
      .order('position', { ascending: true });
    if (data) {
      this.imageMap.clear();
      for (const img of data as Image[]) {
        if (img.source_id && !this.imageMap.has(img.source_id)) {
          this.imageMap.set(img.source_id, img.url);
        }
      }
    }
  }

  getItemName(item: Competition): string {
    const lang = this.translateService.currentLang();
    const translation = item.translations?.find((t) => t.language?.code === lang);
    return translation?.name || item.translations?.[0]?.name || `Competition #${item.id}`;
  }

  /**
   * Build unique organizer filter options
   */
  private buildOrganizerOptions(competitions: Competition[]): void {
    const organizers = new Set<string>();
    for (const comp of competitions) {
      if (comp.organizer) organizers.add(comp.organizer);
    }
    this.organizerFilterOptions.set(
      Array.from(organizers)
        .sort()
        .map((o) => ({ label: o, value: o })),
    );
  }

  /**
   * Get the translated result for a competition
   */
  getItemResult(item: Competition): string | null {
    const lang = this.translateService.currentLang();
    const translation = item.translations?.find((t) => t.language?.code === lang);
    return translation?.result || item.translations?.[0]?.result || null;
  }

  getItemDescription(item: Competition): string | null {
    const lang = this.translateService.currentLang();
    const translation = item.translations?.find((t) => t.language?.code === lang);
    return translation?.description || item.translations?.[0]?.description || null;
  }

  filteredItems(): Competition[] {
    const all = this.items();
    let filtered = this.showArchived()
      ? all.filter((i) => i.is_archived)
      : all.filter((i) => !i.is_archived);

    // Filter by organizer
    const organizer = this.selectedOrganizer();
    if (organizer) {
      filtered = filtered.filter((i) => i.organizer === organizer);
    }

    // Filter by search text
    const search = this.searchText().toLowerCase().trim();
    if (search) {
      filtered = filtered.filter((i) => {
        const name = this.getItemName(i).toLowerCase();
        const desc = (this.getItemDescription(i) || '').toLowerCase();
        const org = (i.organizer || '').toLowerCase();
        const result = (this.getItemResult(i) || '').toLowerCase();
        return (
          name.includes(search) ||
          desc.includes(search) ||
          org.includes(search) ||
          result.includes(search)
        );
      });
    }

    return filtered;
  }

  paginatedItems(): Competition[] {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredItems().slice(start, start + this.pageSize);
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  private clampPage(): void {
    const maxPage = Math.max(1, Math.ceil(this.filteredItems().length / this.pageSize));
    if (this.currentPage() > maxPage) this.currentPage.set(maxPage);
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.currentPage.set(1);
  }
  onOrganizerFilterChange(value: string): void {
    this.selectedOrganizer.set(value);
    this.currentPage.set(1);
  }

  toggleShowArchived(): void {
    this.showArchived.update((v) => !v);
    this.currentPage.set(1);
  }

  async drop(event: CdkDragDrop<Competition[]>): Promise<void> {
    if (event.previousIndex === event.currentIndex) return;
    const rendered = this.paginatedItems();
    const movedItem = rendered[event.previousIndex];
    const targetItem = rendered[event.currentIndex];
    if (!movedItem || !targetItem) return;
    const allItems = [...this.items()];
    const fromIndex = allItems.findIndex((i) => i.id === movedItem.id);
    const toIndex = allItems.findIndex((i) => i.id === targetItem.id);
    if (fromIndex < 0 || toIndex < 0) return;
    moveItemInArray(allItems, fromIndex, toIndex);
    allItems.forEach((item, i) => ((item as unknown as { position: number }).position = i));
    this.items.set(allItems);
    const updates = allItems.map((item, i) => ({ id: item.id, position: i }));
    try {
      await this.crudService.updatePositions('competitions', updates);
    } catch (err) {
      this.logger.error('Error updating positions:', err);
      await this.loadItems();
    }
  }

  async togglePin(item: Competition): Promise<void> {
    try {
      await this.crudService.togglePin('competitions', item.id, !item.is_pinned);
      await this.loadItems();
    } catch (err) {
      this.logger.error('Error toggling pin:', err);
    }
  }

  async toggleArchive(item: Competition): Promise<void> {
    try {
      if (item.is_archived) {
        await this.crudService.unarchive('competitions', item.id);
      } else {
        await this.crudService.archive('competitions', item.id);
      }
      await this.loadItems();
    } catch (err) {
      this.logger.error('Error toggling archive:', err);
    }
  }

  confirmDelete(item: Competition): void {
    this.itemToDelete = item;
    this.confirmDialog().open();
  }

  async deleteItem(): Promise<void> {
    if (!this.itemToDelete) return;
    try {
      await this.crudService.delete('competitions', this.itemToDelete.id);
      await this.loadItems();
    } catch (err) {
      this.logger.error('Error deleting item:', err);
    } finally {
      this.itemToDelete = null;
    }
  }
}
