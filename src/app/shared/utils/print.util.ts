/** Clase que el CSS de impresión usa para decidir qué imprimir — ver `relocateForPrint`. */
export const PRINT_TARGET_CLASS = 'print-target';

/**
 * Saca temporalmente un elemento de donde esté (típicamente dentro de un `p-dialog`, que
 * PrimeNG centra con `transform`) y lo reinserta como hijo directo de `<body>` justo antes de
 * imprimir. Sin esto, `position: fixed` dentro del modal toma ese ancestro con `transform` como
 * "contenedor de posicionamiento" (así lo define la spec de CSS Transforms para fixed/absolute,
 * sin excepción para impresión) en vez de la página — el ticket terminaba apareciendo centrado a
 * media hoja en vez de pegado arriba. Moverlo a `document.body` elimina cualquier ancestro con
 * transform de por medio, así que ya no hay ambigüedad posible.
 *
 * También le agrega la clase `print-target`, que es lo único que el CSS de impresión hace
 * visible (ver styles.scss). Usar un selector único (id) para `selector`, no `.receipt-print-area`
 * directo — esa clase puede repetirse (el recibo de venta y el corte de caja usan la misma, y
 * ambos pueden seguir montados en el DOM a la vez aunque su modal esté cerrado, porque PrimeNG
 * solo oculta el `p-dialog` sin destruir el contenido proyectado) y sin esto ambos imprimían a la
 * vez, encimados.
 *
 * Devuelve una función para regresarlo a su lugar original (mismo padre, misma posición exacta
 * vía el hermano siguiente) y quitarle la clase — llamarla en el callback `afterprint`.
 */
export function relocateForPrint(selector: string): (() => void) | null {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el || !el.parentElement) return null;

  const originalParent = el.parentElement;
  const originalNextSibling = el.nextSibling;

  el.classList.add(PRINT_TARGET_CLASS);
  document.body.appendChild(el);

  return () => {
    el.classList.remove(PRINT_TARGET_CLASS);
    if (originalNextSibling) originalParent.insertBefore(el, originalNextSibling);
    else originalParent.appendChild(el);
  };
}
