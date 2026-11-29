import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { SearchableSelectComponent, ISelectOption } from '../../../../shared/components/searchable-select/searchable-select.component';
import { AuthService } from '../../../../core/services/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { BranchesService } from '../../../branches/services/branches.service';
import { CustomersService } from '../../../customers/services/customers.service';
import { ProductsService } from '../../../products/services/products.service';
import { CompaniesService } from '../../../companies/services/companies.service';
import { QuotesService } from '../../services/quotes.service';
import { IBranch } from '../../../../core/models/branch.models';
import { ICustomer } from '../../../../core/models/customer.models';
import { IProduct } from '../../../../core/models/product.models';
import { ICompany } from '../../../../core/models/company.models';
import { ICreateQuoteItemRequest } from '../../../../core/models/quote.models';

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

interface ICartLine {
  productId: number;
  productName: string;
  productSku: string | null;
  unitPrice: number;
  taxRateValue: number;
  quantity: number;
  discountAmount: number;
}

@Component({
  selector: 'app-quote-form',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, SearchableSelectComponent],
  templateUrl: './quote-form.component.html',
  styleUrl: './quote-form.component.scss'
})
export class QuoteFormComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly notify = inject(NotificationService);
  private readonly branchesService = inject(BranchesService);
  private readonly customersService = inject(CustomersService);
  private readonly productsService = inject(ProductsService);
  private readonly companiesService = inject(CompaniesService);
  private readonly quotesService = inject(QuotesService);

  branches = signal<IBranch[]>([]);
  customers = signal<ICustomer[]>([]);
  products = signal<IProduct[]>([]);
  companies = signal<ICompany[]>([]);

  lines = signal<ICartLine[]>([]);
  saving = signal(false);

  form: { companyId: number | null; branchId: number | null; customerId: number | null; expiresAt: string; notes: string } = {
    companyId: null,
    branchId: null,
    customerId: null,
    expiresAt: '',
    notes: ''
  };

  readonly isSystemAdmin = this.authService.isSystemAdmin;

  readonly effectiveCompanyId = computed<number | null>(() =>
    this.isSystemAdmin() ? this.form.companyId : (this.authService.currentUser()?.companyId ?? null)
  );

  readonly availableBranches = computed<IBranch[]>(() => {
    const companyId = this.effectiveCompanyId();
    return this.branches().filter((b) => b.isActive && (companyId === null || b.companyId === companyId));
  });

  readonly availableCustomers = computed<ICustomer[]>(() => {
    const companyId = this.effectiveCompanyId();
    return this.customers().filter((c) => c.isActive && (companyId === null || c.companyId === companyId));
  });

  /** Insumos (kind="Supply") no se pueden cotizar — mismo rechazo que QuotesController.Create */
  readonly availableProductsToAdd = computed<IProduct[]>(() => {
    const companyId = this.effectiveCompanyId();
    const inCartIds = new Set(this.lines().map((l) => l.productId));
    return this.products().filter(
      (p) => p.isActive && p.kind !== 'Supply' && (companyId === null || p.companyId === companyId) && !inCartIds.has(p.id)
    );
  });

  readonly subtotal = computed(() => round2(this.lines().reduce((s, l) => s + l.quantity * l.unitPrice, 0)));
  readonly discountTotal = computed(() => round2(this.lines().reduce((s, l) => s + l.discountAmount, 0)));
  readonly taxTotal = computed(() =>
    round2(
      this.lines().reduce((s, l) => {
        const lineSubtotal = round2(l.quantity * l.unitPrice) - l.discountAmount;
        return s + round2(lineSubtotal * l.taxRateValue);
      }, 0)
    )
  );
  readonly total = computed(() => round2(this.subtotal() - this.discountTotal() + this.taxTotal()));

  ngOnInit(): void {
    this.branchesService.getAll().subscribe({ next: (data) => this.branches.set(data), error: () => {} });
    this.customersService.getAll().subscribe({ next: (data) => this.customers.set(data), error: () => {} });
    this.productsService.getAll().subscribe({ next: (data) => this.products.set(data), error: () => {} });

    if (this.isSystemAdmin()) {
      this.companiesService.getAll().subscribe({ next: (data) => this.companies.set(data), error: () => {} });
    }
  }

  branchOptions(): ISelectOption[] {
    return this.availableBranches().map((b) => ({ value: b.id, label: b.name }));
  }

  customerOptions(): ISelectOption[] {
    return [
      { value: null, label: 'Cliente ocasional' },
      ...this.availableCustomers().map((c) => ({ value: c.id, label: c.name }))
    ];
  }

  companyOptions(): ISelectOption[] {
    return this.companies().map((c) => ({ value: c.id, label: c.name }));
  }

  onCompanyChange(): void {
    this.form.branchId = null;
    this.form.customerId = null;
    this.lines.set([]);
  }

  lineTotal(line: ICartLine): number {
    const lineSubtotal = round2(line.quantity * line.unitPrice) - line.discountAmount;
    const tax = round2(lineSubtotal * line.taxRateValue);
    return lineSubtotal + tax;
  }

  // ===== Agregar producto al carrito =====
  showAddModal = false;
  productToAdd: number | null = null;
  quantityToAdd: number | null = 1;
  discountToAdd = 0;

  onAddProduct(): void {
    this.productToAdd = null;
    this.quantityToAdd = 1;
    this.discountToAdd = 0;
    this.showAddModal = true;
  }

  productToAddOptions(): ISelectOption[] {
    return this.availableProductsToAdd().map((p) => ({ value: p.id, label: p.name + (p.sku ? ` (${p.sku})` : '') }));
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

    const product = this.products().find((p) => p.id === this.productToAdd);
    if (!product) return;

    const lineGross = round2(this.quantityToAdd * product.price);
    if (this.discountToAdd > lineGross) {
      this.notify.warn('El descuento no puede exceder el total de la línea');
      return;
    }

    this.lines.update((lines) => [
      ...lines,
      {
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        unitPrice: product.price,
        taxRateValue: product.taxRateValue ?? 0,
        quantity: this.quantityToAdd!,
        discountAmount: this.discountToAdd || 0
      }
    ]);
    this.showAddModal = false;
  }

  onRemoveLine(productId: number): void {
    this.lines.update((lines) => lines.filter((l) => l.productId !== productId));
  }

  // ===== Guardar =====
  onSave(): void {
    if (!this.form.branchId) {
      this.notify.warn('Selecciona una sucursal');
      return;
    }
    if (this.lines().length === 0) {
      this.notify.warn('Agrega al menos un producto');
      return;
    }

    const items: ICreateQuoteItemRequest[] = this.lines().map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
      discountAmount: l.discountAmount
    }));

    this.saving.set(true);
    this.quotesService
      .create({
        branchId: this.form.branchId,
        customerId: this.form.customerId,
        expiresAt: this.form.expiresAt || null,
        notes: this.form.notes || null,
        items,
        companyId: this.isSystemAdmin() ? (this.form.companyId ?? undefined) : undefined
      })
      .subscribe({
        next: (quote) => {
          this.saving.set(false);
          this.notify.success(`Cotización #${quote.folioNumber} creada`);
          this.router.navigate(['/cotizaciones', quote.id]);
        },
        error: (e) => { this.saving.set(false); this.notify.httpError(e); }
      });
  }

  goBack(): void {
    this.router.navigate(['/cotizaciones']);
  }
}
