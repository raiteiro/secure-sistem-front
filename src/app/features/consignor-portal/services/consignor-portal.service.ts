import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  IConsignorProduct,
  IConsignorBalance,
  IConsignorSaleFilters,
  IConsignorSettlementFilters
} from '../../../core/models/consignor-portal.models';
import { IConsignmentSale, IConsignmentSettlement } from '../../../core/models/consignment.models';
import { IPagedResult } from '../../../core/models/pagination.models';

/** Datos del propio consignador logueado — ver ConsignorPortalController en el backend */
@Injectable({ providedIn: 'root' })
export class ConsignorPortalService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/consignor-portal`;

  getMyProducts(): Observable<IConsignorProduct[]> {
    return this.http.get<IConsignorProduct[]>(`${this.apiUrl}/products`);
  }

  getMySales(filters?: IConsignorSaleFilters): Observable<IPagedResult<IConsignmentSale>> {
    let params = new HttpParams();
    if (filters?.pending !== undefined) params = params.set('pending', String(filters.pending));
    if (filters?.from) params = params.set('from', filters.from);
    if (filters?.to) params = params.set('to', filters.to);
    if (filters?.page) params = params.set('page', filters.page);
    if (filters?.pageSize) params = params.set('pageSize', filters.pageSize);
    return this.http.get<IPagedResult<IConsignmentSale>>(`${this.apiUrl}/sales`, { params });
  }

  getMyBalance(): Observable<IConsignorBalance> {
    return this.http.get<IConsignorBalance>(`${this.apiUrl}/balance`);
  }

  getMySettlements(filters?: IConsignorSettlementFilters): Observable<IPagedResult<IConsignmentSettlement>> {
    let params = new HttpParams();
    if (filters?.from) params = params.set('from', filters.from);
    if (filters?.to) params = params.set('to', filters.to);
    if (filters?.page) params = params.set('page', filters.page);
    if (filters?.pageSize) params = params.set('pageSize', filters.pageSize);
    return this.http.get<IPagedResult<IConsignmentSettlement>>(`${this.apiUrl}/settlements`, { params });
  }
}
