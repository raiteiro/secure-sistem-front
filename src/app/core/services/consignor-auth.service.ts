import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, finalize, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  IConsignorLoginRequest,
  IConsignorLoginResponse,
  IConsignorInfo,
  IConsignorRefreshTokenRequest
} from '../models/consignor-portal.models';

// Claves propias (nunca las de AuthService) — así una sesión de staff y una de consignador
// pueden convivir en pestañas distintas del mismo navegador sin pisarse.
const TOKEN_KEY = 'consignor_token';
const CONSIGNOR_KEY = 'consignor_info';
const REFRESH_TOKEN_KEY = 'consignor_refresh_token';
const EXPIRES_AT_KEY = 'consignor_expires_at';

const REFRESH_MARGIN_MS = 5 * 60 * 1000;

/**
 * Autenticación del portal de consignadores (/consignadores) — un Supplier con
 * IsConsignor=true, logueado con Supplier.Username/PasswordHash (creados desde el modal de
 * Proveedores, nunca autogestionados). Deliberadamente separado de AuthService: no hay
 * Role/Permission, switchCompany ni changePassword para este actor en esta versión.
 */
@Injectable({ providedIn: 'root' })
export class ConsignorAuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiUrl}/ConsignorAuth`;

  private _token = signal<string | null>(this.loadToken());
  private _currentConsignor = signal<IConsignorInfo | null>(this.loadConsignor());
  private _refreshToken: string | null = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  private refreshTimerId: ReturnType<typeof setTimeout> | null = null;
  private refreshInFlight$: Observable<IConsignorLoginResponse> | null = null;

  readonly currentConsignor = this._currentConsignor.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());

  constructor() {
    const expiresAt = sessionStorage.getItem(EXPIRES_AT_KEY);
    if (this._token() && expiresAt) {
      this.scheduleRefresh(expiresAt);
    }
  }

  get token(): string | null {
    return this._token();
  }

  login(credentials: IConsignorLoginRequest): Observable<IConsignorLoginResponse> {
    return this.http.post<IConsignorLoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => this.applySession(response))
    );
  }

  refresh(): Observable<IConsignorLoginResponse> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const request: IConsignorRefreshTokenRequest = { refreshToken: this._refreshToken ?? '' };
    this.refreshInFlight$ = this.http.post<IConsignorLoginResponse>(`${this.apiUrl}/refresh`, request).pipe(
      tap((response) => this.applySession(response)),
      catchError((error: HttpErrorResponse) => {
        this.logout();
        return throwError(() => error);
      }),
      finalize(() => { this.refreshInFlight$ = null; }),
      shareReplay(1)
    );
    return this.refreshInFlight$;
  }

  logout(): void {
    const refreshToken = this._refreshToken;
    this.clearSession();
    this.router.navigate(['/consignadores/login']);

    if (refreshToken) {
      const request: IConsignorRefreshTokenRequest = { refreshToken };
      this.http.post<void>(`${this.apiUrl}/logout`, request).subscribe({ error: () => {} });
    }
  }

  private applySession(response: IConsignorLoginResponse): void {
    this._token.set(response.token);
    this._currentConsignor.set(response.consignor);
    this._refreshToken = response.refreshToken;
    sessionStorage.setItem(TOKEN_KEY, response.token);
    sessionStorage.setItem(CONSIGNOR_KEY, JSON.stringify(response.consignor));
    sessionStorage.setItem(REFRESH_TOKEN_KEY, response.refreshToken);
    sessionStorage.setItem(EXPIRES_AT_KEY, response.expiresAt);
    this.scheduleRefresh(response.expiresAt);
  }

  private clearSession(): void {
    if (this.refreshTimerId) {
      clearTimeout(this.refreshTimerId);
      this.refreshTimerId = null;
    }
    this._token.set(null);
    this._currentConsignor.set(null);
    this._refreshToken = null;
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(CONSIGNOR_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(EXPIRES_AT_KEY);
  }

  private scheduleRefresh(expiresAt: string): void {
    if (this.refreshTimerId) {
      clearTimeout(this.refreshTimerId);
    }

    const delay = new Date(expiresAt).getTime() - Date.now() - REFRESH_MARGIN_MS;
    this.refreshTimerId = setTimeout(() => {
      this.refresh().subscribe({ error: () => {} });
    }, Math.max(delay, 0));
  }

  private loadToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  private loadConsignor(): IConsignorInfo | null {
    const data = sessionStorage.getItem(CONSIGNOR_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
}
