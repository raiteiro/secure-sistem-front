/** Respuesta de GET /api/Suppliers y /api/Suppliers/{id} */
export interface ISupplier {
  id: number;
  name: string;
  taxId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  /** Si es true, se le puede asignar como consignador a un producto (ver product.models.ts) */
  isConsignor: boolean;
  /** Usuario de acceso al portal de consignadores (/consignadores). Null si no tiene acceso configurado */
  username: string | null;
  /** true si ya tiene usuario/contraseña configurados (nunca se expone el hash) */
  hasLoginEnabled: boolean;
  companyId: number;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  modifiedAt: string | null;
  modifiedBy: string | null;
}

/** Body para POST /api/Suppliers y POST /api/Suppliers/{id}/update */
export interface ISupplierRequest {
  name: string;
  taxId?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  isConsignor: boolean;
  /** Obligatorio (junto con password) cuando isConsignor es true — da acceso al portal de consignadores */
  username?: string | null;
  /** Al editar, deja vacío/null para no cambiar la contraseña actual */
  password?: string | null;
  /** Solo admin de sistema: crea el proveedor en otra empresa. Si se omite, usa la empresa del que llama. */
  companyId?: number;
}
