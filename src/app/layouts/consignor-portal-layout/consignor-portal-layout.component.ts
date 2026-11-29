import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConsignorAuthService } from '../../core/services/consignor-auth.service';

/**
 * Layout del portal de consignadores (/consignadores) — deliberadamente sin SidebarComponent ni
 * menú: un consignador es un Supplier logueado, no un usuario interno del sistema, y no navega
 * nada fuera de este portal.
 */
@Component({
  selector: 'app-consignor-portal-layout',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './consignor-portal-layout.component.html',
  styleUrl: './consignor-portal-layout.component.scss'
})
export class ConsignorPortalLayoutComponent {
  readonly consignorAuthService = inject(ConsignorAuthService);

  onLogout(): void {
    this.consignorAuthService.logout();
  }
}
