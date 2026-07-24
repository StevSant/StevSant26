import { Component, OnInit, signal, viewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { TranslateService } from '@core/services/translate.service';
import { SkillCategory, SkillCategoryTranslation } from '@core/models';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { SkillCategoryItemComponent } from './skill-category-item/skill-category-item.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { LoggerService } from '@core/services/logger.service';
import { CrudService, TranslationDataService } from '@core/services';
import { MatIcon } from '@angular/material/icon';
import { DashboardListSkeletonComponent } from '@shared/components/dashboard-list-skeleton/dashboard-list-skeleton.component';
import { DashboardListErrorComponent } from '@shared/components/dashboard-list-error/dashboard-list-error.component';

@Component({
  selector: 'app-skill-category-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    DragDropModule,
    ConfirmDialogComponent,
    TranslatePipe,
    SkillCategoryItemComponent,
    MatIcon,
    PaginationComponent,
    DashboardListSkeletonComponent,
    DashboardListErrorComponent,
  ],
  templateUrl: './skill-category-list.component.html',
})
export class SkillCategoryListComponent implements OnInit {
  private crudService = inject(CrudService);
  private translationDataService = inject(TranslationDataService);
  private translateService = inject(TranslateService);
  private logger = inject(LoggerService);

  confirmDialog = viewChild.required<ConfirmDialogComponent>('confirmDialog');
  loading = signal(true);
  error = signal(false);
  showArchived = signal(false);
  items = signal<SkillCategory[]>([]);
  itemToDelete: SkillCategory | null = null;

  // Pagination
  currentPage = signal(1);
  pageSize = 10;

  async ngOnInit(): Promise<void> {
    await this.loadItems();
  }

  async loadItems(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const { data, error } =
        await this.translationDataService.getAllWithTranslations<SkillCategory>(
          'skill_category',
          'skill_category_translation',
          'position',
          true,
        );
      if (error) throw error;
      this.items.set(data || []);
      this.clampPage();
    } catch (err) {
      this.error.set(true);
      this.logger.error('Error loading skill categories:', err);
    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Get the translated name for a skill category
   */
  getItemName(item: SkillCategory): string {
    const lang = this.translateService.currentLang();
    const translation = item.translations?.find((t) => t.language?.code === lang);
    return translation?.name || item.translations?.[0]?.name || `Category #${item.id}`;
  }

  /**
   * Get the translated approach for a skill category
   */
  getItemApproach(item: SkillCategory): string | null {
    const lang = this.translateService.currentLang();
    const translation = item.translations?.find((t) => t.language?.code === lang);
    return translation?.approach || item.translations?.[0]?.approach || null;
  }

  filteredItems(): SkillCategory[] {
    const all = this.items();
    return this.showArchived()
      ? all.filter((i) => i.is_archived)
      : all.filter((i) => !i.is_archived);
  }

  paginatedItems(): SkillCategory[] {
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

  toggleShowArchived(): void {
    this.showArchived.update((v) => !v);
    this.currentPage.set(1);
  }

  async drop(event: CdkDragDrop<SkillCategory[]>): Promise<void> {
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
    allItems.forEach((item, i) => ((item as any).position = i));
    this.items.set(allItems);
    const updates = allItems.map((item, i) => ({ id: item.id, position: i }));
    try {
      await this.crudService.updatePositions('skill_category', updates);
    } catch (err) {
      this.logger.error('Error updating positions:', err);
      await this.loadItems();
    }
  }

  async togglePin(item: SkillCategory): Promise<void> {
    try {
      await this.crudService.togglePin('skill_category', item.id, !item.is_pinned);
      await this.loadItems();
    } catch (err) {
      this.logger.error('Error toggling pin:', err);
    }
  }

  async toggleArchive(item: SkillCategory): Promise<void> {
    try {
      if (item.is_archived) {
        await this.crudService.unarchive('skill_category', item.id);
      } else {
        await this.crudService.archive('skill_category', item.id);
      }
      await this.loadItems();
    } catch (err) {
      this.logger.error('Error toggling archive:', err);
    }
  }

  confirmDelete(item: SkillCategory): void {
    this.itemToDelete = item;
    this.confirmDialog().open();
  }

  async deleteItem(): Promise<void> {
    if (!this.itemToDelete) return;
    try {
      await this.crudService.delete('skill_category', this.itemToDelete.id);
      await this.loadItems();
    } catch (err) {
      this.logger.error('Error deleting item:', err);
    } finally {
      this.itemToDelete = null;
    }
  }
}
