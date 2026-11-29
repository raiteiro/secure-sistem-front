import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { PagerComponent } from '../../../../shared/components/pager/pager.component';
import { InventoryCountsService } from '../../../warehouses/services/inventory-counts.service';
import { WarehousesService } from '../../../warehouses/services/warehouses.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { IInventoryCountListItem } from '../../../../core/models/inventory-count.models';
import { IWarehouse } from '../../../../core/models/warehouse.models';

const STATUS_LABELS: Record<string, string> = {
  Draft: 'En curso',
  Completed: 'Completado',
  Cancelled: 'Cancelado'
};

@Component({
  selector: 'app-inventory-count-list',
  standalone: true,
  imports: [CommonModule, TableModule, HasPermissionDirective, TooltipDirective, PagerComponent],
  templateUrl: './inventory-count-list.component.html',
  styleUrl: './inventory-count-list.component.scss'
})
export class InventoryCountListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly countsService = inject(InventoryCountsService);
  private readonly warehousesService = inject(WarehousesService);
  private readonly notify = inject(NotificationService);

  readonly statusLabels = STATUS_LABELS;
  readonly warehouseId = Number(this.route.snapshot.paramMap.get('id'));

  warehouse = signal<IWarehouse | null>(null);
  counts = signal<IInventoryCountListItem[]>([]);
  loading = signal(true);
  creating = signal(false);

  readonly pageSize = 20;
  page = signal(1);
  totalPages = signal(1);
  totalCount = signal(0);

  ngOnInit(): void {
    this.warehousesService.getById(this.warehouseId).subscribe({
      next: (w) => this.warehouse.set(w),
      error: () => {}
    });
    this.loadCounts();
  }

  private loadCounts(): void {
    this.loading.set(true);
    this.countsService.getAll({ warehouseId: this.warehouseId, page: this.page(), pageSize: this.pageSize }).subscribe({
      next: (result) => {
        this.counts.set(result.items);
        this.totalPages.set(result.totalPages);
        this.totalCount.set(result.totalCount);
        this.loading.set(false);
      },
      error: (e) => { this.loading.set(false); this.notify.httpError(e); }
    });
  }

  onPageChange(page: number): void {
    this.page.set(page);
    this.loadCounts();
  }

  onNewCount(): void {
    this.creating.set(true);
    this.countsService.create({ warehouseId: this.warehouseId }).subscribe({
      next: (count) => {
        this.creating.set(false);
        this.router.navigate(['/catalogo/almacenes', this.warehouseId, 'conteos', count.id]);
      },
      error: (e) => { this.creating.set(false); this.notify.httpError(e); }
    });
  }

  onView(count: IInventoryCountListItem): void {
    this.router.navigate(['/catalogo/almacenes', this.warehouseId, 'conteos', count.id]);
  }

  goBack(): void {
    this.router.navigate(['/catalogo/almacenes', this.warehouseId]);
  }
}
