import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DialogModule } from 'primeng/dialog';
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';
import { NotificationService } from '../../core/services/notification.service';
import { DashboardShortcutsService } from '../../core/services/dashboard-shortcuts.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { INavigationRoute } from '../../core/models/navigation.models';
import { IDashboardShortcut } from '../../core/models/dashboard-shortcut.models';
import { ILowStockProduct } from '../../core/models/dashboard.models';
import { SearchableSelectComponent, ISelectOption } from '../../shared/components/searchable-select/searchable-select.component';

interface IShortcutForm {
  routePath: string | null;
  label: string;
  icon: string;
}

const EMPTY_FORM: IShortcutForm = { routePath: null, label: '', icon: '' };

/**
 * Accesos directos personales: cada usuario arma su propia lista de rutas favoritas desde el
 * árbol de navegación que ya tiene permiso de ver (`NavigationService.routes`, ya resuelto por el
 * backend para su usuario). No es un permiso nuevo — solo un atajo de UI, el guard de la ruta
 * sigue siendo quien manda si al final puede entrar o no.
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, SearchableSelectComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly navService = inject(NavigationService);
  private readonly notify = inject(NotificationService);
  private readonly shortcutsService = inject(DashboardShortcutsService);
  private readonly dashboardService = inject(DashboardService);

  shortcuts = signal<IDashboardShortcut[]>([]);
  loading = signal(true);

  lowStockProducts = signal<ILowStockProduct[]>([]);
  loadingLowStock = signal(true);

  showModal = false;
  saving = signal(false);
  form: IShortcutForm = { ...EMPTY_FORM };

  ngOnInit(): void {
    this.loadShortcuts();
    this.loadLowStockProducts();
  }

  private loadLowStockProducts(): void {
    this.loadingLowStock.set(true);
    this.dashboardService.getLowStockProducts().subscribe({
      next: (data) => { this.lowStockProducts.set(data); this.loadingLowStock.set(false); },
      error: () => this.loadingLowStock.set(false)
    });
  }

  private loadShortcuts(): void {
    this.loading.set(true);
    this.shortcutsService.getMine().subscribe({
      next: (data) => { this.shortcuts.set(data); this.loading.set(false); },
      error: (e) => { this.notify.httpError(e); this.loading.set(false); }
    });
  }

  /** Todas las rutas navegables del árbol del usuario, con el nombre de su apartado como prefijo */
  private readonly flatRoutes = computed<INavigationRoute[]>(() => {
    const result: INavigationRoute[] = [];
    const walk = (items: INavigationRoute[]): void => {
      for (const item of items) {
        if (item.routePath !== '#' && item.children.length === 0) {
          result.push(item);
        } else {
          walk(item.children);
        }
      }
    };
    walk(this.navService.routes());
    return result;
  });

  readonly routeOptions = computed<ISelectOption<string>[]>(() =>
    this.flatRoutes().map((route) => ({ value: route.routePath, label: route.windowName }))
  );

  onOpenAdd(): void {
    this.form = { ...EMPTY_FORM };
    this.showModal = true;
  }

  /** Al elegir una ruta, precarga etiqueta e ícono desde la ruta de navegación (ambos editables) */
  onRouteChange(): void {
    const route = this.flatRoutes().find((r) => r.routePath === this.form.routePath);
    if (!route) return;
    if (!this.form.label) this.form.label = route.windowName;
    this.form.icon = route.icon;
  }

  onSave(): void {
    if (!this.form.routePath) {
      this.notify.warn('Selecciona una ruta');
      return;
    }
    if (!this.form.label.trim()) {
      this.notify.warn('La etiqueta es obligatoria');
      return;
    }

    this.saving.set(true);
    this.shortcutsService.create({
      routePath: this.form.routePath,
      label: this.form.label.trim(),
      icon: this.form.icon || null
    }).subscribe({
      next: (shortcut) => {
        this.saving.set(false);
        this.showModal = false;
        this.shortcuts.update((list) => [...list, shortcut]);
        this.notify.success('Acceso directo agregado');
      },
      error: (e) => { this.saving.set(false); this.notify.httpError(e); }
    });
  }

  onRemove(shortcut: IDashboardShortcut, event: Event): void {
    event.stopPropagation();
    this.shortcutsService.remove(shortcut.id).subscribe({
      next: () => {
        this.shortcuts.update((list) => list.filter((s) => s.id !== shortcut.id));
        this.notify.success('Acceso directo eliminado');
      },
      error: (e) => this.notify.httpError(e)
    });
  }

  onNavigate(shortcut: IDashboardShortcut): void {
    this.router.navigate([shortcut.routePath]);
  }

  onViewWarehouse(product: ILowStockProduct): void {
    this.router.navigate(['/catalogo/almacenes', product.warehouseId]);
  }

  /** Mismo fallback que el sidebar: FA directo si está disponible, sino PrimeIcons genérico */
  mapIcon(icon: string): string {
    if (!icon) return 'pi pi-star';
    if (icon.startsWith('fas ') || icon.startsWith('far ') || icon.startsWith('fab ')) return icon;
    return 'pi pi-star';
  }
}
