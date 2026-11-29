import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ConsignorAuthService } from '../../../core/services/consignor-auth.service';
import { IConsignorLoginRequest } from '../../../core/models/consignor-portal.models';

@Component({
  selector: 'app-consignor-login',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule],
  templateUrl: './consignor-login.component.html',
  styleUrl: './consignor-login.component.scss'
})
export class ConsignorLoginComponent {
  private readonly consignorAuthService = inject(ConsignorAuthService);
  private readonly router = inject(Router);

  credentials: IConsignorLoginRequest = { username: '', password: '' };
  isLoading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  onLogin(): void {
    if (!this.credentials.username || !this.credentials.password) {
      this.errorMessage.set('Usuario y contraseña son obligatorios');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.consignorAuthService.login(this.credentials).subscribe({
      next: () => this.router.navigate(['/consignadores/inicio']),
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.error?.message ?? 'Credenciales inválidas o error de conexión'
        );
      }
    });
  }
}
