import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { PagerComponent } from '../../../../shared/components/pager/pager.component';
import { PurchaseOrdersService } from '../../services/purchase-orders.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { IPurchaseOrderListItem, PurchaseOrderStatus } from '../../../../core/models/purchase-order.models';

const STATUS_LABELS: Record<string, string> = {
  Pending: 'Pendiente',
  Received: 'Recibida',
  Cancelled: 'Cancelada'
};

@Component({
  selector: 'app-purchase-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, HasPermissionDirective, TooltipDirective, PagerComponent],
  templateUrl: './purchase-order-list.component.html',
  styleUrl: './purchase-order-list.component.scss'
})
export class PurchaseOrderListComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly ordersService = inject(PurchaseOrdersService);
  private readonly notify = inject(NotificationService);

  readonly statusLabels = STATUS_LABELS;

  orders = signal<IPurchaseOrderListItem[]>([]);
  loading = signal(true);

  statusFilter: PurchaseOrderStatus | '' = '';
  fromFilter = '';
  toFilter = '';

  readonly pageSize = 20;
  page = signal(1);
  totalPages = signal(1);
  totalCount = signal(0);

  ngOnInit(): void {
    this.loadOrders();
  }

  private loadOrders(): void {
    this.loading.set(true);
    this.ordersService
      .getAll({
        status: this.statusFilter || undefined,
        from: this.fromFilter || undefined,
        to: this.toFilter || undefined,
        page: this.page(),
        pageSize: this.pageSize
      })
      .subscribe({
        next: (result) => {
          this.orders.set(result.items);
          this.totalPages.set(result.totalPages);
          this.totalCount.set(result.totalCount);
          this.loading.set(false);
        },
        error: (e) => { this.loading.set(false); this.notify.httpError(e); }
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadOrders();
  }

  onPageChange(page: number): void {
    this.page.set(page);
    this.loadOrders();
  }

  onNewOrder(): void {
    this.router.navigate(['/ordenes-compra', 'nueva']);
  }

  onView(order: IPurchaseOrderListItem): void {
    this.router.navigate(['/ordenes-compra', order.id]);
  }
}
