import { IPageFilters } from './pagination.models';

/** "Draft": en captura, editable. "Completed"/"Cancelled": cerrado, de solo lectura. */
export type InventoryCountStatus = 'Draft' | 'Completed' | 'Cancelled';

/** Body de POST /api/InventoryCounts: snapshotea todo el stock activo (sin combos) del almacén */
export interface ICreateInventoryCountRequest {
  warehouseId: number;
  notes?: string | null;
}

/** Body de POST /api/InventoryCounts/{id}/lines */
export interface IAddInventoryCountLineRequest {
  productId: number;
}

/** Body de POST /api/InventoryCounts/{id}/lines/{lineId}/count */
export interface ISetCountedQuantityRequest {
  countedQuantity: number;
}

/** Línea de un conteo */
export interface IInventoryCountLine {
  id: number;
  productId: number;
  productName: string;
  productSku: string | null;
  unitAbbreviation: string;
  unitDecimalPlaces: number;
  /** Lo que mostraba el sistema cuando se agregó la línea — solo de referencia, ver backend */
  systemQuantity: number;
  /** Cantidad contada en cada intento. Null hasta que se captura ese intento */
  attempt1Quantity: number | null;
  attempt2Quantity: number | null;
  attempt3Quantity: number | null;
  /** Cantidad del intento actual (IInventoryCount.currentAttempt) menos systemQuantity. Null si ese intento no se ha contado */
  difference: number | null;
}

/** Respuesta de GET/POST /api/InventoryCounts/{id} y variantes de escritura sobre un conteo */
export interface IInventoryCount {
  id: number;
  folioNumber: number;
  status: InventoryCountStatus;
  /** 1, 2 o 3 — intento activo (o en el que quedó, si ya se cerró). Hasta 3 intentos por conteo */
  currentAttempt: number;
  warehouseId: number;
  warehouseName: string;
  notes: string | null;
  userId: number;
  username: string;
  companyId: number;
  createdAt: string;
  createdBy: string;
  closedAt: string | null;
  closedBy: string | null;
  lines: IInventoryCountLine[];
}

/** Fila liviana del historial paginado — sin líneas, ver IInventoryCount para el detalle */
export interface IInventoryCountListItem {
  id: number;
  folioNumber: number;
  status: InventoryCountStatus;
  currentAttempt: number;
  warehouseId: number;
  warehouseName: string;
  userId: number;
  username: string;
  lineCount: number;
  companyId: number;
  createdAt: string;
  createdBy: string;
  closedAt: string | null;
}

/** Respuesta de POST /api/InventoryCounts/{id}/complete */
export interface ICompleteInventoryCountResult {
  count: IInventoryCount;
  totalLinesCount: number;
  adjustedLinesCount: number;
}

/** Query params opcionales de GET /api/InventoryCounts */
export interface IInventoryCountFilters extends IPageFilters {
  warehouseId?: number;
  status?: InventoryCountStatus;
  from?: string;
  to?: string;
}
