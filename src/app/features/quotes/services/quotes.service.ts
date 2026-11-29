import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  IConvertQuoteToSaleRequest,
  ICreateQuoteRequest,
  IQuote,
  IQuoteFilters,
  IQuoteListItem
} from '../../../core/models/quote.models';
import { IPagedResult } from '../../../core/models/pagination.models';

@Injectable({ providedIn: 'root' })
export class QuotesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Quotes`;

  /** Historial, más reciente primero. Paginado — ver `IPagedResult` */
  getAll(filters?: IQuoteFilters): Observable<IPagedResult<IQuoteListItem>> {
    let params = new HttpParams();
    if (filters?.customerId) params = params.set('customerId', filters.customerId);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.from) params = params.set('from', filters.from);
    if (filters?.to) params = params.set('to', filters.to);
    if (filters?.page) params = params.set('page', filters.page);
    if (filters?.pageSize) params = params.set('pageSize', filters.pageSize);
    return this.http.get<IPagedResult<IQuoteListItem>>(this.apiUrl, { params });
  }

  getById(id: number): Observable<IQuote> {
    return this.http.get<IQuote>(`${this.apiUrl}/${id}`);
  }

  create(request: ICreateQuoteRequest): Observable<IQuote> {
    return this.http.post<IQuote>(this.apiUrl, request);
  }

  cancel(id: number): Observable<IQuote> {
    return this.http.post<IQuote>(`${this.apiUrl}/${id}/cancel`, {});
  }

  convertToSale(id: number, request: IConvertQuoteToSaleRequest): Observable<IQuote> {
    return this.http.post<IQuote>(`${this.apiUrl}/${id}/convert-to-sale`, request);
  }
}
