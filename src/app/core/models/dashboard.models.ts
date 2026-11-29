/** Respuesta de GET /api/Dashboard/low-stock-products */
export interface ILowStockProduct {
  warehouseId: number;
  warehouseName: string;
  productId: number;
  productName: string;
  productSku: string | null;
  quantity: number;
  minStock: number;
}
