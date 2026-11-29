import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ICreateDashboardShortcutRequest,
  IDashboardShortcut,
  IReorderDashboardShortcutsRequest
} from '../models/dashboard-shortcut.models';

@Injectable({ providedIn: 'root' })
export class DashboardShortcutsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/DashboardShortcuts`;

  getMine(): Observable<IDashboardShortcut[]> {
    return this.http.get<IDashboardShortcut[]>(`${this.apiUrl}/my`);
  }

  create(request: ICreateDashboardShortcutRequest): Observable<IDashboardShortcut> {
    return this.http.post<IDashboardShortcut>(this.apiUrl, request);
  }

  remove(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/remove`, {});
  }

  reorder(request: IReorderDashboardShortcutsRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/reorder`, request);
  }
}
