import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { SearchableSelectComponent, ISelectOption } from '../../../../shared/components/searchable-select/searchable-select.component';
import { QuotesService } from '../../services/quotes.service';
import { WarehousesService } from '../../../warehouses/services/warehouses.service';
import { CashSessionsService } from '../../../cash-sessions/services/cash-sessions.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { IQuote, QuoteStatus } from '../../../../core/models/quote.models';
import { IWarehouse } from '../../../../core/models/warehouse.models';
import { ICashSession } from '../../../../core/models/cash-session.models';
import { PaymentMethod } from '../../../../core/models/sale.models';
import { PAYMENT_METHOD_LABELS } from '../../../../core/constants/payment-methods';

const STATUS_LABELS: Record<QuoteStatus, string> = {
  Open: 'Abierta',
  Converted: 'Convertida',
  Cancelled: 'Cancelada'
};

interface IPaymentLine {
  id: number;
  method: PaymentMethod;
  amount: number;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

@Component({
  selector: 'app-quote-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, ConfirmDialogModule, HasPermissionDirective, SearchableSelectComponent],
  providers: [ConfirmationService],
  templateUrl: './quote-detail.component.html',
  styleUrl: './quote-detail.component.scss'
})
export class QuoteDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly quotesService = inject(QuotesService);
  private readonly warehousesService = inject(WarehousesService);
  private readonly cashSessionsService = inject(CashSessionsService);
  private readonly confirmService = inject(ConfirmationService);
  private readonly notify = inject(NotificationService);

  readonly statusLabels = STATUS_LABELS;
  readonly paymentMethodLabels = PAYMENT_METHOD_LABELS;
  readonly paymentMethods: PaymentMethod[] = ['Cash', 'Debit', 'Credit', 'Transfer', 'Zelle', 'Stripe', 'Other'];
  readonly quoteId = Number(this.route.snapshot.paramMap.get('id'));

  quote = signal<IQuote | null>(null);
  loading = signal(true);
  warehouses = signal<IWarehouse[]>([]);

  readonly isOpen = computed(() => this.quote()?.status === 'Open');

  readonly availableWarehouses = computed<IWarehouse[]>(() => {
    const quote = this.quote();
    if (!quote) return [];
    return this.warehouses().filter((w) => w.isActive && (w.branchId === quote.branchId || w.branchId === null));
  });

  ngOnInit(): void {
    this.loadQuote();
    this.warehousesService.getAll().subscribe({ next: (data) => this.warehouses.set(data), error: () => {} });
  }

  private loadQuote(): void {
    this.loading.set(true);
    this.quotesService.getById(this.quoteId).subscribe({
      next: (quote) => { this.quote.set(quote); this.loading.set(false); },
      error: (e) => { this.loading.set(false); this.notify.httpError(e); }
    });
  }

  warehouseOptions(): ISelectOption[] {
    return this.availableWarehouses().map((w) => ({ value: w.id, label: w.name }));
  }

  goBack(): void {
    this.router.navigate(['/cotizaciones']);
  }

  // ===== Cancelar =====
  cancelling = signal(false);

  onCancel(): void {
    this.confirmService.confirm({
      message: '¿Cancelar esta cotización?',
      header: 'Cancelar cotización',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Sí, cancelar',
      rejectLabel: 'No',
      accept: () => {
        this.cancelling.set(true);
        this.quotesService.cancel(this.quoteId).subscribe({
          next: (quote) => { this.cancelling.set(false); this.quote.set(quote); this.notify.success('Cotización cancelada'); },
          error: (e) => { this.cancelling.set(false); this.notify.httpError(e); }
        });
      }
    });
  }

  // ===== Convertir a venta =====
  showConvertModal = false;
  converting = signal(false);
  convertWarehouseId: number | null = null;
  currentSession = signal<ICashSession | null>(null);
  sessionLoading = signal(false);
  useOpenSession = false;
  paymentLines = signal<IPaymentLine[]>([]);
  private nextPaymentLineId = 0;

  readonly paidAmount = computed(() => round2(this.paymentLines().reduce((s, p) => s + (p.amount || 0), 0)));
  readonly paidDifference = computed(() => round2((this.quote()?.total ?? 0) - this.paidAmount()));

  onOpenConvert(): void {
    const quote = this.quote();
    if (!quote) return;

    this.convertWarehouseId = null;
    this.currentSession.set(null);
    this.useOpenSession = false;
    this.nextPaymentLineId = 0;
    this.paymentLines.set([{ id: this.nextPaymentLineId++, method: 'Cash', amount: quote.total }]);
    this.showConvertModal = true;

    this.sessionLoading.set(true);
    this.cashSessionsService.getCurrent().subscribe({
      next: (session) => {
        this.sessionLoading.set(false);
        if (session.companyId === quote.companyId) {
          this.currentSession.set(session);
          this.useOpenSession = true;
        }
      },
      error: () => { this.sessionLoading.set(false); this.currentSession.set(null); }
    });
  }

  addPaymentLine(): void {
    const remaining = Math.max(0, this.paidDifference());
    this.paymentLines.update((lines) => [...lines, { id: this.nextPaymentLineId++, method: 'Cash', amount: remaining }]);
  }

  removePaymentLine(id: number): void {
    this.paymentLines.update((lines) => lines.filter((l) => l.id !== id));
  }

  updatePaymentMethod(id: number, method: PaymentMethod): void {
    this.paymentLines.update((lines) => lines.map((l) => (l.id === id ? { ...l, method } : l)));
  }

  updatePaymentAmount(id: number, amount: number): void {
    this.paymentLines.update((lines) => lines.map((l) => (l.id === id ? { ...l, amount: amount || 0 } : l)));
  }

  onConvert(): void {
    const quote = this.quote();
    if (!quote) return;

    if (!this.convertWarehouseId) {
      this.notify.warn('Selecciona un almacén');
      return;
    }
    if (this.paymentLines().length === 0) {
      this.notify.warn('Agrega al menos un pago');
      return;
    }
    if (Math.abs(this.paidDifference()) > 0.01) {
      this.notify.warn(`Los pagos deben sumar exactamente el total (${quote.total.toFixed(2)})`);
      return;
    }

    const cashSessionId = this.useOpenSession && this.currentSession() ? this.currentSession()!.id : null;

    this.converting.set(true);
    this.quotesService
      .convertToSale(this.quoteId, {
        warehouseId: this.convertWarehouseId,
        cashSessionId,
        payments: this.paymentLines().map((p) => ({ method: p.method, amount: p.amount }))
      })
      .subscribe({
        next: (updated) => {
          this.converting.set(false);
          this.showConvertModal = false;
          this.quote.set(updated);
          this.notify.success(`Cotización convertida a la venta #${updated.convertedSaleId}`);
        },
        error: (e) => { this.converting.set(false); this.notify.httpError(e); }
      });
  }
}
