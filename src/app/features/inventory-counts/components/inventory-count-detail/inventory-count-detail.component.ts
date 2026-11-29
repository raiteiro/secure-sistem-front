import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { InventoryCountsService } from '../../../warehouses/services/inventory-counts.service';
import { ProductsService } from '../../../products/services/products.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { IInventoryCount, IInventoryCountLine } from '../../../../core/models/inventory-count.models';
import { IProduct } from '../../../../core/models/product.models';
import { quantityDecimalsError, quantityStep } from '../../../../core/utils/quantity.util';

const STATUS_LABELS: Record<string, string> = {
  Draft: 'En curso',
  Completed: 'Completado',
  Cancelled: 'Cancelado'
};

const MAX_ATTEMPTS = 3;

@Component({
  selector: 'app-inventory-count-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, DialogModule, ConfirmDialogModule, HasPermissionDirective, TooltipDirective],
  providers: [ConfirmationService],
  templateUrl: './inventory-count-detail.component.html',
  styleUrl: './inventory-count-detail.component.scss'
})
export class InventoryCountDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly countsService = inject(InventoryCountsService);
  private readonly productsService = inject(ProductsService);
  private readonly confirmService = inject(ConfirmationService);
  private readonly notify = inject(NotificationService);

  readonly statusLabels = STATUS_LABELS;
  readonly maxAttempts = MAX_ATTEMPTS;
  readonly countId = Number(this.route.snapshot.paramMap.get('countId'));

  count = signal<IInventoryCount | null>(null);
  loading = signal(true);
  allProducts = signal<IProduct[]>([]);

  readonly isDraft = computed(() => this.count()?.status === 'Draft');
  readonly canRepeat = computed(() => this.isDraft() && (this.count()?.currentAttempt ?? 1) < MAX_ATTEMPTS);
  /** Columnas de intento a mostrar: 1..currentAttempt */
  readonly attemptsToShow = computed(() => {
    const n = this.count()?.currentAttempt ?? 1;
    return Array.from({ length: n }, (_, i) => i + 1);
  });

  readonly pendingCount = computed(() => {
    const count = this.count();
    if (!count) return 0;
    return count.lines.filter((l) => this.attemptValue(l, count.currentAttempt) === null).length;
  });
  readonly adjustedCount = computed(
    () => this.count()?.lines.filter((l) => l.difference !== null && l.difference !== 0).length ?? 0
  );

  /** Productos activos de la misma empresa, no combo, que todavía no están en este conteo */
  readonly availableProductsToAdd = computed<IProduct[]>(() => {
    const count = this.count();
    if (!count) return [];
    const inCountIds = new Set(count.lines.map((l) => l.productId));
    return this.allProducts().filter(
      (p) => p.isActive && !p.isCombo && p.companyId === count.companyId && !inCountIds.has(p.id)
    );
  });

  ngOnInit(): void {
    this.loadCount();
    this.productsService.getAll().subscribe({
      next: (data) => this.allProducts.set(data),
      error: () => {}
    });
  }

  private loadCount(): void {
    this.loading.set(true);
    this.countsService.getById(this.countId).subscribe({
      next: (count) => { this.count.set(count); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.notify.httpError(e); }
    });
  }

  lineStep(line: IInventoryCountLine): number {
    return quantityStep(line.unitDecimalPlaces);
  }

  /** Valor capturado en un intento dado (1, 2 o 3) para una línea */
  attemptValue(line: IInventoryCountLine, attempt: number): number | null {
    switch (attempt) {
      case 1: return line.attempt1Quantity;
      case 2: return line.attempt2Quantity;
      case 3: return line.attempt3Quantity;
      default: return null;
    }
  }

  goBack(): void {
    const warehouseId = this.count()?.warehouseId;
    this.router.navigate(['/catalogo/almacenes', warehouseId ?? '', 'conteos']);
  }

  // ===== Capturar cantidad contada (siempre sobre el intento activo) =====
  onCurrentAttemptInput(line: IInventoryCountLine, rawValue: string): void {
    const count = this.count();
    if (!count) return;

    const value = rawValue === '' ? null : Number(rawValue);
    if (value === null) return;

    const decimalsError = quantityDecimalsError(value, line.unitDecimalPlaces, line.productName);
    if (decimalsError) {
      this.notify.warn(decimalsError);
      this.loadCount();
      return;
    }

    this.countsService.setCountedQuantity(this.countId, line.id, { countedQuantity: value }).subscribe({
      next: (updated) => this.patchLine(updated),
      error: (e) => { this.notify.httpError(e); this.loadCount(); }
    });
  }

  private patchLine(updated: IInventoryCountLine): void {
    const count = this.count();
    if (!count) return;
    this.count.set({ ...count, lines: count.lines.map((l) => (l.id === updated.id ? updated : l)) });
  }

  // ===== Agregar producto =====
  showAddModal = false;
  addingLine = signal(false);
  productToAdd: number | null = null;

  onAddProduct(): void {
    this.productToAdd = null;
    this.showAddModal = true;
  }

  onSaveAddProduct(): void {
    if (!this.productToAdd) {
      this.notify.warn('Selecciona un producto');
      return;
    }

    this.addingLine.set(true);
    this.countsService.addLine(this.countId, { productId: this.productToAdd }).subscribe({
      next: () => {
        this.addingLine.set(false);
        this.showAddModal = false;
        this.notify.success('Producto agregado al conteo');
        this.loadCount();
      },
      error: (e) => { this.addingLine.set(false); this.notify.httpError(e); }
    });
  }

  // ===== Quitar producto =====
  onRemoveLine(line: IInventoryCountLine): void {
    this.confirmService.confirm({
      message: `¿Quitar "${line.productName}" de este conteo?`,
      header: 'Confirmar',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.countsService.removeLine(this.countId, line.id).subscribe({
          next: () => { this.notify.success('Producto quitado del conteo'); this.loadCount(); },
          error: (e) => this.notify.httpError(e)
        });
      }
    });
  }

  // ===== Repetir / Finalizar / Cancelar =====
  repeating = signal(false);
  completing = signal(false);
  cancelling = signal(false);

  onRepeat(): void {
    const count = this.count();
    if (!count) return;

    if (this.pendingCount() > 0) {
      this.notify.warn(`Faltan ${this.pendingCount()} producto(s) por contar en el intento ${count.currentAttempt}.`);
      return;
    }

    const nextAttempt = count.currentAttempt + 1;
    this.confirmService.confirm({
      message: `Se agregará una columna de Intento ${nextAttempt} y se deberán volver a contar todos los productos. ¿Repetir el conteo?`,
      header: 'Repetir conteo',
      icon: 'pi pi-replay',
      acceptLabel: 'Sí, repetir',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.repeating.set(true);
        this.countsService.repeat(this.countId).subscribe({
          next: (count) => {
            this.repeating.set(false);
            this.count.set(count);
            this.notify.success(`Intento ${count.currentAttempt} iniciado`);
          },
          error: (e) => { this.repeating.set(false); this.notify.httpError(e); }
        });
      }
    });
  }

  onComplete(): void {
    const count = this.count();
    if (!count) return;

    if (this.pendingCount() > 0) {
      this.notify.warn(`Faltan ${this.pendingCount()} producto(s) por contar.`);
      return;
    }

    this.confirmService.confirm({
      message:
        this.adjustedCount() > 0
          ? `Se ajustará el stock de ${this.adjustedCount()} producto(s) con diferencia. ¿Finalizar el conteo?`
          : 'No hay diferencias que ajustar. ¿Finalizar el conteo?',
      header: 'Finalizar conteo',
      icon: 'pi pi-check-circle',
      acceptLabel: 'Sí, finalizar',
      rejectLabel: 'Cancelar',
      accept: () => {
        this.completing.set(true);
        this.countsService.complete(this.countId).subscribe({
          next: (result) => {
            this.completing.set(false);
            this.count.set(result.count);
            this.notify.success(
              result.adjustedLinesCount > 0
                ? `Conteo finalizado: ${result.adjustedLinesCount} producto(s) ajustado(s)`
                : 'Conteo finalizado sin diferencias'
            );
          },
          error: (e) => { this.completing.set(false); this.notify.httpError(e); }
        });
      }
    });
  }

  onCancel(): void {
    this.confirmService.confirm({
      message: '¿Cancelar este conteo? No se tocará el stock.',
      header: 'Cancelar conteo',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, cancelar',
      rejectLabel: 'No',
      accept: () => {
        this.cancelling.set(true);
        this.countsService.cancel(this.countId).subscribe({
          next: (count) => { this.cancelling.set(false); this.count.set(count); this.notify.success('Conteo cancelado'); },
          error: (e) => { this.cancelling.set(false); this.notify.httpError(e); }
        });
      }
    });
  }

  // ===== Imprimir PDF (solo una vez cerrado) =====
  printing = signal(false);

  onPrintPdf(): void {
    this.printing.set(true);
    const popup = window.open('', '_blank');

    this.countsService.getPdf(this.countId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        if (popup) popup.location.href = url;
        else window.open(url, '_blank');
        this.printing.set(false);
      },
      error: (e) => {
        popup?.close();
        this.printing.set(false);
        this.notify.httpError(e);
      }
    });
  }
}
