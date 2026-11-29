import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ConsignorAuthService } from '../services/consignor-auth.service';

export const consignorAuthGuard: CanActivateFn = () => {
  const consignorAuthService = inject(ConsignorAuthService);
  const router = inject(Router);

  if (consignorAuthService.isAuthenticated()) {
    return true;
  }

  router.navigate(['/consignadores/login']);
  return false;
};
