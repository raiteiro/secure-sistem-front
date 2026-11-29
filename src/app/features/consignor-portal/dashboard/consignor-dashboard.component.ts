import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PagerComponent } from '../../../shared/components/pager/pager.component';
import { ConsignorPortalService } from '../services/consignor-portal.service';
import { NotificationService } from '../../../core/services/notification.service';
import { IConsignorProduct, IConsignorBalance } from '../../../core/models/consignor-portal.models';
import { IConsignmentSale, IConsignmentSettlement } from '../../../core/models/consignment.models';

type ConsignorTab = 'products' | 'sales' | 'balance';

/** Portal de solo lectura del propio consignador — equivalente recortado de ConsignmentListComponent */
@Component({
  selector: 'app-consignor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, PagerComponent],
  templateUrl: './consignor-dashboard.component.html',
  styleUrl: './consignor-dashboard.component.scss'
})
export class ConsignorDashboardComponent implements OnInit {
  private readonly portalService = inject(ConsignorPortalService);
  private readonly notify = inject(NotificationService);

  activeTab = signal<ConsignorTab>('products');

  products = signal<IConsignorProduct[]>([]);
  productsLoading = signal(true);

  sales = signal<IConsignmentSale[]>([]);
  salesLoading = signal(false);
  private salesLoaded = false;
  salesFilterFrom = '';
  salesFilterTo = '';
  readonly salesPageSize = 25;
  salesPage = signal(1);
  salesTotalPages = signal(1);
  salesTotalCount = signal(0);

  balance = signal<IConsignorBalance | null>(null);
  balanceLoading = signal(false);
  settlements = signal<IConsignmentSettlement[]>([]);
  settlementsLoading = signal(false);
  private balanceLoaded = false;
  readonly settlementsPageSize = 25;
  settlementsPage = signal(1);
  settlementsTotalPages = signal(1);
  settlementsTotalCount = signal(0);

  ngOnInit(): void {
    this.loadProducts();
  }

  onSelectTab(tab: ConsignorTab): void {
    this.activeTab.set(tab);
    if (tab === 'sales' && !this.salesLoaded) this.loadSales();
    if (tab === 'balance' && !this.balanceLoaded) this.loadBalanceAndSettlements();
  }

  loadProducts(): void {
    this.productsLoading.set(true);
    this.portalService.getMyProducts().subscribe({
      next: (data) => { this.products.set(data); this.productsLoading.set(false); },
      error: (e) => { this.notify.httpError(e); this.productsLoading.set(false); }
    });
  }

  loadSales(): void {
    this.salesLoading.set(true);
    this.portalService.getMySales({
      ...(this.salesFilterFrom ? { from: this.salesFilterFrom } : {}),
      ...(this.salesFilterTo ? { to: this.salesFilterTo } : {}),
      page: this.salesPage(),
      pageSize: this.salesPageSize
    }).subscribe({
      next: (result) => {
        this.sales.set(result.items);
        this.salesTotalPages.set(result.totalPages);
        this.salesTotalCount.set(result.totalCount);
        this.salesLoading.set(false);
        this.salesLoaded = true;
      },
      error: (e) => { this.notify.httpError(e); this.salesLoading.set(false); }
    });
  }

  onSalesFilterChange(): void {
    this.salesPage.set(1);
    this.loadSales();
  }

  onSalesPageChange(page: number): void {
    this.salesPage.set(page);
    this.loadSales();
  }

  loadBalanceAndSettlements(): void {
    this.balanceLoading.set(true);
    this.portalService.getMyBalance().subscribe({
      next: (data) => { this.balance.set(data); this.balanceLoading.set(false); },
      error: (e) => { this.notify.httpError(e); this.balanceLoading.set(false); }
    });
    this.loadSettlements();
  }

  loadSettlements(): void {
    this.settlementsLoading.set(true);
    this.portalService.getMySettlements({
      page: this.settlementsPage(),
      pageSize: this.settlementsPageSize
    }).subscribe({
      next: (result) => {
        this.settlements.set(result.items);
        this.settlementsTotalPages.set(result.totalPages);
        this.settlementsTotalCount.set(result.totalCount);
        this.settlementsLoading.set(false);
        this.balanceLoaded = true;
      },
      error: (e) => { this.notify.httpError(e); this.settlementsLoading.set(false); }
    });
  }

  onSettlementsPageChange(page: number): void {
    this.settlementsPage.set(page);
    this.loadSettlements();
  }
}
