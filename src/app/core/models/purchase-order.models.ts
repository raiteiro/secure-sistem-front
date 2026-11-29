import { IPageFilters } from './pagination.models';

/** "Pending": nada o solo parte recibida. "Received": todas las líneas completas. "Cancelled": descartada */
export type PurchaseOrderStatus = 'Pending' | 'Received' | 'Cancelled';

/** Body de POST /api/PurchaseOrders */
export interface ICreatePurchaseOrderItemRequest {
  productId: number;
  quantity: number;
  unitCost: number;
}

export interface ICreatePurchaseOrderRequest {
  supplierId: number;
  warehouseId: number;
  notes?: string | null;
  items: ICreatePurchaseOrderItemRequest[];
  /** Solo admin de sistema: crea la orden en otra empresa. Si se omite, usa la empresa del que llama */
  companyId?: number;
}

/** Body de POST /api/PurchaseOrders/{id}/receive */
export interface IReceivePurchaseOrderItemRequest {
  purchaseOrderItemId: number;
  quantity: number;
}

export interface IReceivePurchaseOrderRequest {
  items: IReceivePurchaseOrderItemRequest[];
  notes?: string | null;
}

export interface IPurchaseOrderLine {
  id: number;
  productId: number;
  productName: string;
  productSku: string | null;
  quantity: number;
  unitCost: number;
  total: number;
  quantityReceived: number;
  quantityPending: number;
}

/** Respuesta de GET/POST /api/PurchaseOrders/{id} y variantes de escritura */
export interface IPurchaseOrder {
  id: number;
  folioNumber: number;
  supplierId: number;
  supplierName: string;
  warehouseId: number;
  warehouseName: string;
  userId: number;
  username: string;
  status: PurchaseOrderStatus;
  notes: string | null;
  total: number;
  receivedAt: string | null;
  receivedBy: string | null;
  items: IPurchaseOrderLine[];
  companyId: number;
  createdAt: string;
  createdBy: string;
  modifiedAt: string | null;
  modifiedBy: string | null;
}

/** Fila liviana del historial paginado — misma forma que IPurchaseOrder, sin items */
export type IPurchaseOrderListItem = Omit<IPurchaseOrder, 'items'>;

/** Query params opcionales de GET /api/PurchaseOrders */
export interface IPurchaseOrderFilters extends IPageFilters {
  supplierId?: number;
  status?: PurchaseOrderStatus;
  from?: string;
  to?: string;
}
