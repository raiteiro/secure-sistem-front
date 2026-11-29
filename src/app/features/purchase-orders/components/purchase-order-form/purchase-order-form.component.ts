import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { SearchableSelectComponent, ISelectOption } from '../../../../shared/components/searchable-select/searchable-select.component';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { SuppliersService } from '../../../suppliers/services/suppliers.service';
import { WarehousesService } from '../../../warehouses/services/warehouses.service';
import { ProductsService } from '../../../products/services/products.service';
import { CompaniesService } from '../../../companies/services/companies.service';
import { PurchaseOrdersService } from '../../services/purchase-orders.service';
import { ISupplier } from '../../../../core/models/supplier.models';
import { IWarehouse } from '../../../../core/models/warehouse.models';
import { IProduct } from '../../../../core/models/product.models';
import { ICompany } from '../../../../core/models/company.models';
import { ICreatePurchaseOrderItemRequest } from '../../../../core/models/purchase-order.models';

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

interface ICartLine {
  productId: number;
  productName: string;
  productSku: string | null;
  quantity: number;
  unitCost: number;
}

@Component({
  selector: 'app-purchase-order-form',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, SearchableSelectComponent],
  templateUrl: './purchase-order-form.component.html',
  styleUrl: './purchase-order-form.component.scss'
})
export class PurchaseOrderFormComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly notify = inject(NotificationService);
  private readonly suppliersService = inject(SuppliersService);
  private readonly warehousesService = inject(WarehousesService);
  private readonly productsService = inject(ProductsService);
  private readonly companiesService = inject(CompaniesService);
  private readonly ordersService = inject(PurchaseOrdersService);

  suppliers = signal<ISupplier[]>([]);
  warehouses = signal<IWarehouse[]>([]);
  products = signal<IProduct[]>([]);
  companies = signal<ICompany[]>([]);

  lines = signal<ICartLine[]>([]);
  saving = signal(false);

  form: { companyId: number | null; supplierId: number | null; warehouseId: number | null; notes: string } = {
    companyId: null,
    supplierId: null,
    warehouseId: null,
    notes: ''
  };

  readonly isSystemAdmin = this.authService.isSystemAdmin;

  readonly effectiveCompanyId = computed<number | null>(() =>
    this.isSystemAdmin() ? this.form.companyId : (this.authService.currentUser()?.companyId ?? null)
  );

  readonly availableSuppliers = computed<ISupplier[]>(() => {
    const companyId = this.effectiveCompanyId();
    return this.suppliers().filter((s) => s.isActive && (companyId === null || s.companyId === companyId));
  });

  readonly availableWarehouses = computed<IWarehouse[]>(() => {
    const companyId = this.effectiveCompanyId();
    return this.warehouses().filter((w) => w.isActive && (companyId === null || w.companyId === companyId));
  });

  /** Un combo no tiene stock propio — mismo rechazo que PurchaseOrdersController.Create */
  readonly availableProductsToAdd = computed<IProduct[]>(() => {
    const companyId = this.effectiveCompanyId();
    const inCartIds = new Set(this.lines().map((l) => l.productId));
    return this.products().filter(
      (p) => p.isActive && !p.isCombo && (companyId === null || p.companyId === companyId) && !inCartIds.has(p.id)
    );
  });

  readonly total = computed(() => round2(this.lines().reduce((s, l) => s + l.quantity * l.unitCost, 0)));

  ngOnInit(): void {
    this.suppliersService.getAll().subscribe({ next: (data) => this.suppliers.set(data), error: () => {} });
    this.warehousesService.getAll().subscribe({ next: (data) => this.warehouses.set(data), error: () => {} });
    this.productsService.getAll().subscribe({ next: (data) => this.products.set(data), error: () => {} });

    if (this.isSystemAdmin()) {
      this.companiesService.getAll().subscribe({ next: (data) => this.companies.set(data), error: () => {} });
    }
  }

  supplierOptions(): ISelectOption[] {
    return this.availableSuppliers().map((s) => ({ value: s.id, label: s.name }));
  }

  warehouseOptions(): ISelectOption[] {
    return this.availableWarehouses().map((w) => ({ value: w.id, label: w.name }));
  }

  companyOptions(): ISelectOption[] {
    return this.companies().map((c) => ({ value: c.id, label: c.name }));
  }

  onCompanyChange(): void {
    this.form.supplierId = null;
    this.form.warehouseId = null;
    this.lines.set([]);
  }

  lineTotal(line: ICartLine): number {
    return round2(line.quantity * line.unitCost);
  }

  // ===== Agregar producto al carrito =====
  showAddModal = false;
  productToAdd: number | null = null;
  quantityToAdd: number | null = 1;
  unitCostToAdd: number | null = null;

  onAddProduct(): void {
    this.productToAdd = null;
    this.quantityToAdd = 1;
    this.unitCostToAdd = null;
    this.showAddModal = true;
  }

  productToAddOptions(): ISelectOption[] {
    return this.availableProductsToAdd().map((p) => ({ value: p.id, label: p.name + (p.sku ? ` (${p.sku})` : '') }));
  }

  onProductToAddChange(): void {
    const product = this.products().find((p) => p.id === this.productToAdd);
    if (product?.cost !== null && product?.cost !== undefined) {
      this.unitCostToAdd = product.cost;
    }
  }

  onSaveAddProduct(): void {
    if (!this.productToAdd) {
      this.notify.warn('Selecciona un producto');
      return;
    }
    if (!this.quantityToAdd || this.quantityToAdd <= 0) {
      this.notify.warn('La cantidad debe ser mayor a cero');
      return;
    }
    if (this.unitCostToAdd === null || this.unitCostToAdd < 0) {
      this.notify.warn('Captura el costo unitario');
      return;
    }

    const product = this.products().find((p) => p.id === this.productToAdd);
    if (!product) return;

    this.lines.update((lines) => [
      ...lines,
      {
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        quantity: this.quantityToAdd!,
        unitCost: this.unitCostToAdd!
      }
    ]);
    this.showAddModal = false;
  }

  onRemoveLine(productId: number): void {
    this.lines.update((lines) => lines.filter((l) => l.productId !== productId));
  }

  // ===== Guardar =====
  onSave(): void {
    if (!this.form.supplierId) {
      this.notify.warn('Selecciona un proveedor');
      return;
    }
    if (!this.form.warehouseId) {
      this.notify.warn('Selecciona un almacén');
      return;
    }
    if (this.lines().length === 0) {
      this.notify.warn('Agrega al menos un producto');
      return;
    }

    const items: ICreatePurchaseOrderItemRequest[] = this.lines().map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
      unitCost: l.unitCost
    }));

    this.saving.set(true);
    this.ordersService
      .create({
        supplierId: this.form.supplierId,
        warehouseId: this.form.warehouseId,
        notes: this.form.notes || null,
        items,
        companyId: this.isSystemAdmin() ? (this.form.companyId ?? undefined) : undefined
      })
      .subscribe({
        next: (order) => {
          this.saving.set(false);
          this.notify.success(`Orden de compra #${order.folioNumber} creada`);
          this.router.navigate(['/ordenes-compra', order.id]);
        },
        error: (e) => { this.saving.set(false); this.notify.httpError(e); }
      });
  }

  goBack(): void {
    this.router.navigate(['/ordenes-compra']);
  }
}
