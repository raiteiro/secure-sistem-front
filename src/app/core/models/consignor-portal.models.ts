import { IPageFilters } from './pagination.models';

/** Request para POST /api/ConsignorAuth/login */
export interface IConsignorLoginRequest {
  username: string;
  password: string;
}

/** Respuesta del login del portal de consignadores */
export interface IConsignorLoginResponse {
  token: string;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  consignor: IConsignorInfo;
}

/** Request para POST /api/ConsignorAuth/refresh y /logout */
export interface IConsignorRefreshTokenRequest {
  refreshToken: string;
}

/** Info del consignador autenticado (es un Supplier, no un User) */
export interface IConsignorInfo {
  id: number;
  name: string;
  username: string;
  companyId: number;
  companyName: string;
}

/** Item de GET /api/consignor-portal/products: un producto consignado en un almacén con stock */
export interface IConsignorProduct {
  productId: number;
  productName: string;
  sku: string | null;
  price: number;
  commissionType: string;
  commissionValue: number;
  warehouseName: string;
  quantity: number;
}

/** GET /api/consignor-portal/balance */
export interface IConsignorBalance {
  pendingSalesCount: number;
  pendingAmount: number;
}

/** Query params opcionales de GET /api/consignor-portal/sales */
export interface IConsignorSaleFilters extends IPageFilters {
  pending?: boolean;
  from?: string;
  to?: string;
}

/** Query params opcionales de GET /api/consignor-portal/settlements */
export interface IConsignorSettlementFilters extends IPageFilters {
  from?: string;
  to?: string;
}
