import { Routes } from '@angular/router';

export const WAREHOUSES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./components/warehouse-list/warehouse-list.component').then(
        (m) => m.WarehouseListComponent
      )
  },
  {
    path: ':id',
    loadComponent: () =>
      import('./components/warehouse-detail/warehouse-detail.component').then(
        (m) => m.WarehouseDetailComponent
      )
  },
  {
    path: ':id/conteos',
    loadComponent: () =>
      import('../inventory-counts/components/inventory-count-list/inventory-count-list.component').then(
        (m) => m.InventoryCountListComponent
      )
  },
  {
    path: ':id/conteos/:countId',
    loadComponent: () =>
      import('../inventory-counts/components/inventory-count-detail/inventory-count-detail.component').then(
        (m) => m.InventoryCountDetailComponent
      )
  }
];
