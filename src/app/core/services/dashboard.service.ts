import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ILowStockProduct } from '../models/dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Dashboard`;

  /** Solo de los almacenes donde el usuario logueado es responsable — vacío si no tiene ninguno */
  getLowStockProducts(): Observable<ILowStockProduct[]> {
    return this.http.get<ILowStockProduct[]>(`${this.apiUrl}/low-stock-products`);
  }
}
