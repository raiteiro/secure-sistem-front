import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { PurchaseOrdersService } from '../../services/purchase-orders.service';
import { ProductsService } from '../../../products/services/products.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { IPurchaseOrder, IPurchaseOrderLine, PurchaseOrderStatus } from '../../../../core/models/purchase-order.models';
import { IProduct } from '../../../../core/models/product.models';
import { quantityDecimalsError, quantityStep } from '../../../../core/utils/quantity.util';

const STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  Pending: 'Pendiente',
  Received: 'Recibida',
  Cancelled: 'Cancelada'
};

interface IReceiveLine {
  purchaseOrderItemId: number;
  productName: string;
  unitAbbreviation: string;
  unitDecimalPlaces: number;
  quantityPending: number;
  quantityToReceive: number | null;
}

@Component({
  selector: 'app-purchase-order-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, ConfirmDialogModule, HasPermissionDirective],
  providers: [ConfirmationService],
  templateUrl: './purchase-order-detail.component.html',
  styleUrl: './purchase-order-detail.component.scss'
})
export class PurchaseOrderDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ordersService = inject(PurchaseOrdersService);
  private readonly productsService = inject(ProductsService);
  private readonly confirmService = inject(ConfirmationService);
  private readonly notify = inject(NotificationService);

  readonly statusLabels = STATUS_LABELS;
  readonly orderId = Number(this.route.snapshot.paramMap.get('id'));

  order = signal<IPurchaseOrder | null>(null);
  loading = signal(true);
  products = signal<IProduct[]>([]);

  readonly isPending = computed(() => this.order()?.status === 'Pending');
  readonly canCancel = computed(() => this.isPending() && !(this.order()?.items.some((i) => i.quantityReceived > 0) ?? false));

  ngOnInit(): void {
    this.loadOrder();
    this.productsService.getAll().subscribe({ next: (data) => this.products.set(data), error: () => {} });
  }

  private loadOrder(): void {
    this.loading.set(true);
    this.ordersService.getById(this.orderId).subscribe({
      next: (order) => { this.order.set(order); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.notify.httpError(e); }
    });
  }

  private unitFor(productId: number): { abbreviation: string; decimalPlaces: number } {
    const product = this.products().find((p) => p.id === productId);
    return { abbreviation: product?.unitAbbreviation ?? '', decimalPlaces: product?.unitDecimalPlaces ?? 4 };
  }

  lineStep(line: IPurchaseOrderLine): number {
    return quantityStep(this.unitFor(line.productId).decimalPlaces);
  }

  lineUnit(line: IPurchaseOrderLine): string {
    return this.unitFor(line.productId).abbreviation;
  }

  receiveStep(line: IReceiveLine): number {
    return quantityStep(line.unitDecimalPlaces);
  }

  goBack(): void {
    this.router.navigate(['/ordenes-compra']);
  }

  // ===== Cancelar =====
  cancelling = signal(false);

  onCancel(): void {
    this.confirmService.confirm({
      message: '¿Cancelar esta orden de compra? No se tocará el inventario.',
      header: 'Cancelar orden',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, cancelar',
      rejectLabel: 'No',
      accept: () => {
        this.cancelling.set(true);
        this.ordersService.cancel(this.orderId).subscribe({
          next: (order) => { this.cancelling.set(false); this.order.set(order); this.notify.success('Orden cancelada'); },
          error: (e) => { this.cancelling.set(false); this.notify.httpError(e); }
        });
      }
    });
  }

  // ===== Recibir =====
  showReceiveModal = false;
  receiving = signal(false);
  receiveLines = signal<IReceiveLine[]>([]);
  receiveNotes = '';

  onOpenReceive(): void {
    const order = this.order();
    if (!order) return;

    this.receiveNotes = '';
    this.receiveLines.set(
      order.items
        .filter((i) => i.quantityPending > 0)
        .map((i) => {
          const unit = this.unitFor(i.productId);
          return {
            purchaseOrderItemId: i.id,
            productName: i.productName,
            unitAbbreviation: unit.abbreviation,
            unitDecimalPlaces: unit.decimalPlaces,
            quantityPending: i.quantityPending,
            quantityToReceive: i.quantityPending
          };
        })
    );
    this.showReceiveModal = true;
  }

  updateReceiveQuantity(line: IReceiveLine, value: number | null): void {
    this.receiveLines.update((lines) =>
      lines.map((l) => (l.purchaseOrderItemId === line.purchaseOrderItemId ? { ...l, quantityToReceive: value } : l))
    );
  }

  onConfirmReceive(): void {
    const toReceive = this.receiveLines().filter((l) => l.quantityToReceive !== null && l.quantityToReceive > 0);

    if (toReceive.length === 0) {
      this.notify.warn('Captura al menos una cantidad a recibir');
      return;
    }

    for (const line of toReceive) {
      if (line.quantityToReceive! > line.quantityPending) {
        this.notify.warn(`No se puede recibir más de ${line.quantityPending} de "${line.productName}"`);
        return;
      }
      const decimalsError = quantityDecimalsError(line.quantityToReceive!, line.unitDecimalPlaces, line.productName);
      if (decimalsError) {
        this.notify.warn(decimalsError);
        return;
      }
    }

    this.receiving.set(true);
    this.ordersService
      .receive(this.orderId, {
        items: toReceive.map((l) => ({ purchaseOrderItemId: l.purchaseOrderItemId, quantity: l.quantityToReceive! })),
        notes: this.receiveNotes || null
      })
      .subscribe({
        next: (order) => {
          this.receiving.set(false);
          this.showReceiveModal = false;
          this.order.set(order);
          this.notify.success(order.status === 'Received' ? 'Orden recibida por completo' : 'Recepción parcial registrada');
        },
        error: (e) => { this.receiving.set(false); this.notify.httpError(e); }
      });
  }
}
