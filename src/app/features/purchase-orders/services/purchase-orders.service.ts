import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  ICreatePurchaseOrderRequest,
  IPurchaseOrder,
  IPurchaseOrderFilters,
  IPurchaseOrderListItem,
  IReceivePurchaseOrderRequest
} from '../../../core/models/purchase-order.models';
import { IPagedResult } from '../../../core/models/pagination.models';

@Injectable({ providedIn: 'root' })
export class PurchaseOrdersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/PurchaseOrders`;

  /** Historial, más reciente primero. Paginado — ver `IPagedResult` */
  getAll(filters?: IPurchaseOrderFilters): Observable<IPagedResult<IPurchaseOrderListItem>> {
    let params = new HttpParams();
    if (filters?.supplierId) params = params.set('supplierId', filters.supplierId);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.from) params = params.set('from', filters.from);
    if (filters?.to) params = params.set('to', filters.to);
    if (filters?.page) params = params.set('page', filters.page);
    if (filters?.pageSize) params = params.set('pageSize', filters.pageSize);
    return this.http.get<IPagedResult<IPurchaseOrderListItem>>(this.apiUrl, { params });
  }

  getById(id: number): Observable<IPurchaseOrder> {
    return this.http.get<IPurchaseOrder>(`${this.apiUrl}/${id}`);
  }

  create(request: ICreatePurchaseOrderRequest): Observable<IPurchaseOrder> {
    return this.http.post<IPurchaseOrder>(this.apiUrl, request);
  }

  receive(id: number, request: IReceivePurchaseOrderRequest): Observable<IPurchaseOrder> {
    return this.http.post<IPurchaseOrder>(`${this.apiUrl}/${id}/receive`, request);
  }

  cancel(id: number): Observable<IPurchaseOrder> {
    return this.http.post<IPurchaseOrder>(`${this.apiUrl}/${id}/cancel`, {});
  }
}
