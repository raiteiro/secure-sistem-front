import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ConsignorAuthService } from '../services/consignor-auth.service';
import { isConsignorPortalRequest } from '../utils/consignor-request.util';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const consignorAuthService = inject(ConsignorAuthService);
  const token = isConsignorPortalRequest(req.url) ? consignorAuthService.token : authService.token;

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(req);
};
