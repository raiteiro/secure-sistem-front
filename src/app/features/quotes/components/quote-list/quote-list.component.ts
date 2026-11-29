import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { HasPermissionDirective } from '../../../../shared/directives/has-permission.directive';
import { TooltipDirective } from '../../../../shared/directives/tooltip.directive';
import { PagerComponent } from '../../../../shared/components/pager/pager.component';
import { QuotesService } from '../../services/quotes.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { IQuoteListItem, QuoteStatus } from '../../../../core/models/quote.models';

const STATUS_LABELS: Record<string, string> = {
  Open: 'Abierta',
  Converted: 'Convertida',
  Cancelled: 'Cancelada'
};

@Component({
  selector: 'app-quote-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, HasPermissionDirective, TooltipDirective, PagerComponent],
  templateUrl: './quote-list.component.html',
  styleUrl: './quote-list.component.scss'
})
export class QuoteListComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly quotesService = inject(QuotesService);
  private readonly notify = inject(NotificationService);

  readonly statusLabels = STATUS_LABELS;

  quotes = signal<IQuoteListItem[]>([]);
  loading = signal(true);

  statusFilter: QuoteStatus | '' = '';
  fromFilter = '';
  toFilter = '';

  readonly pageSize = 20;
  page = signal(1);
  totalPages = signal(1);
  totalCount = signal(0);

  ngOnInit(): void {
    this.loadQuotes();
  }

  private loadQuotes(): void {
    this.loading.set(true);
    this.quotesService
      .getAll({
        status: this.statusFilter || undefined,
        from: this.fromFilter || undefined,
        to: this.toFilter || undefined,
        page: this.page(),
        pageSize: this.pageSize
      })
      .subscribe({
        next: (result) => {
          this.quotes.set(result.items);
          this.totalPages.set(result.totalPages);
          this.totalCount.set(result.totalCount);
          this.loading.set(false);
        },
        error: (e) => { this.loading.set(false); this.notify.httpError(e); }
      });
  }

  onFilterChange(): void {
    this.page.set(1);
    this.loadQuotes();
  }

  onPageChange(page: number): void {
    this.page.set(page);
    this.loadQuotes();
  }

  onNewQuote(): void {
    this.router.navigate(['/cotizaciones', 'nueva']);
  }

  onView(quote: IQuoteListItem): void {
    this.router.navigate(['/cotizaciones', quote.id]);
  }
}
