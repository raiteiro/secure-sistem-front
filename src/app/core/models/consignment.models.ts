import { IPageFilters } from './pagination.models';

/** Item de GET /api/Consignment/balances: cuánto se le debe a cada consignador ahora mismo */
export interface IConsignmentBalance {
  supplierId: number;
  supplierName: string;
  pendingSalesCount: number;
  pendingAmount: number;
}

/** Query params opcionales de GET /api/Consignment/sales. from/to son fechas (sin hora), filtran por CreatedAt */
export interface IConsignmentSaleFilters extends IPageFilters {
  supplierId?: number;
  pending?: boolean;
  from?: string;
  to?: string;
}

/** Item de GET /api/Consignment/sales: bitácora de ventas de artículos consignados (shape real de ConsignmentSaleResponse) */
export interface IConsignmentSale {
  id: number;
  saleItemId: number;
  saleId: number;
  saleFolioNumber: number;
  productId: number;
  productName: string;
  supplierId: number;
  supplierName: string;
  quantity: number;
  /** Monto de la venta correspondiente a este artículo (antes de comisión) */
  saleAmount: number;
  /** Lo que le corresponde al consignador después de aplicar su comisión */
  consignorAmount: number;
  /** Lo que se queda la tienda de esta línea */
  storeAmount: number;
  /** true si la venta que la originó se canceló (queda como registro histórico, no cuenta para saldos) */
  isVoided: boolean;
  settlementId: number | null;
  createdAt: string;
}

/** Body de POST /api/Consignment/settlements: liquida de un golpe todo lo pendiente de un proveedor */
export interface ICreateSettlementRequest {
  supplierId: number;
  notes?: string | null;
}

/** Query params opcionales de GET /api/Consignment/settlements. from/to son fechas (sin hora), filtran por CreatedAt */
export interface IConsignmentSettlementFilters extends IPageFilters {
  from?: string;
  to?: string;
}

/**
 * Respuesta de GET /api/Consignment/settlements (historial) y GET /api/Consignment/settlements/{id}
 * (detalle) — el backend usa el mismo SettlementResponse para ambos, siempre con `sales` incluidas
 * (no hay un "salesCount" separado; usar `sales.length` donde se necesite solo el conteo).
 */
export interface IConsignmentSettlement {
  id: number;
  supplierId: number;
  supplierName: string;
  totalAmount: number;
  notes: string | null;
  sales: IConsignmentSale[];
  companyId: number;
  createdAt: string;
  createdBy: string;
}

/** Alias — GetSettlementById devuelve exactamente el mismo shape que cada item del historial */
export type IConsignmentSettlementDetail = IConsignmentSettlement;
