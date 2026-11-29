/**
 * Unidad de medida del catálogo de la empresa (como categorías/impuestos/proveedores — cada
 * empresa tiene las suyas, ya no es un único catálogo global). `decimalPlaces` decide qué
 * cantidades acepta cualquier producto con esta unidad: 0 = solo enteros (pieza), 2 = hasta
 * centésimos (metro → centímetros), 3 = hasta milésimos (kg → g).
 */
export interface IUnitOfMeasure {
  id: number;
  name: string;
  abbreviation: string;
  /** 0 a 4 */
  decimalPlaces: number;
  companyId: number;
  isActive: boolean;
  /** Cuántos productos activos usan la unidad (el backend no deja bajar decimales si es > 0) */
  productCount: number;
  createdAt: string;
  createdBy: string;
  modifiedAt: string | null;
  modifiedBy: string | null;
}

/** Body de POST /api/UnitsOfMeasure y POST /api/UnitsOfMeasure/{id}/update */
export interface IUnitOfMeasureRequest {
  name: string;
  abbreviation: string;
  decimalPlaces: number;
  /** Solo admin de sistema: crea la unidad en otra empresa. Si se omite, usa la empresa del que llama. */
  companyId?: number;
}
