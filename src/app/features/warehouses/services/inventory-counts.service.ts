import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  IAddInventoryCountLineRequest,
  ICompleteInventoryCountResult,
  ICreateInventoryCountRequest,
  IInventoryCount,
  IInventoryCountFilters,
  IInventoryCountLine,
  IInventoryCountListItem,
  ISetCountedQuantityRequest
} from '../../../core/models/inventory-count.models';
import { IPagedResult } from '../../../core/models/pagination.models';

@Injectable({ providedIn: 'root' })
export class InventoryCountsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/InventoryCounts`;

  /** Historial, más reciente primero. Paginado — ver `IPagedResult` */
  getAll(filters?: IInventoryCountFilters): Observable<IPagedResult<IInventoryCountListItem>> {
    let params = new HttpParams();
    if (filters?.warehouseId) params = params.set('warehouseId', filters.warehouseId);
    if (filters?.status) params = params.set('status', filters.status);
    if (filters?.from) params = params.set('from', filters.from);
    if (filters?.to) params = params.set('to', filters.to);
    if (filters?.page) params = params.set('page', filters.page);
    if (filters?.pageSize) params = params.set('pageSize', filters.pageSize);
    return this.http.get<IPagedResult<IInventoryCountListItem>>(this.apiUrl, { params });
  }

  getById(id: number): Observable<IInventoryCount> {
    return this.http.get<IInventoryCount>(`${this.apiUrl}/${id}`);
  }

  create(request: ICreateInventoryCountRequest): Observable<IInventoryCount> {
    return this.http.post<IInventoryCount>(this.apiUrl, request);
  }

  addLine(countId: number, request: IAddInventoryCountLineRequest): Observable<IInventoryCountLine> {
    return this.http.post<IInventoryCountLine>(`${this.apiUrl}/${countId}/lines`, request);
  }

  removeLine(countId: number, lineId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/${countId}/lines/${lineId}`);
  }

  setCountedQuantity(countId: number, lineId: number, request: ISetCountedQuantityRequest): Observable<IInventoryCountLine> {
    return this.http.post<IInventoryCountLine>(`${this.apiUrl}/${countId}/lines/${lineId}/count`, request);
  }

  /** Mueve el conteo al siguiente intento (2 o 3) — requiere que el intento actual esté completo */
  repeat(countId: number): Observable<IInventoryCount> {
    return this.http.post<IInventoryCount>(`${this.apiUrl}/${countId}/repeat`, {});
  }

  complete(countId: number): Observable<ICompleteInventoryCountResult> {
    return this.http.post<ICompleteInventoryCountResult>(`${this.apiUrl}/${countId}/complete`, {});
  }

  cancel(countId: number): Observable<IInventoryCount> {
    return this.http.post<IInventoryCount>(`${this.apiUrl}/${countId}/cancel`, {});
  }

  /** Solo disponible una vez que el conteo está Completed/Cancelled */
  getPdf(countId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${countId}/pdf`, { responseType: 'blob' });
  }
}
