import { Component } from '@angular/core';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';

/** Placeholder with the shape of a detail page: title and facts, a wide image, then text. */
@Component({
  selector: 'app-portfolio-detail-skeleton',
  standalone: true,
  imports: [SkeletonComponent],
  templateUrl: './portfolio-detail-skeleton.component.html',
})
export class PortfolioDetailSkeletonComponent {}
