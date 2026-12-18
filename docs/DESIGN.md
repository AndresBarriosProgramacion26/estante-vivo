# Estante Vivo: ficha de depósito
Resumen → inventario con filtro → alta de producto → movimiento → historial. Etiquetas editoriales y campos de alto contraste: papel #f2ebdf, tinta #302018, acción #623322 y contorno de foco. Cada formulario tiene una acción principal; la muestra es secundaria y se oculta al haber datos. Estados: inventario vacío, filtro sin coincidencias, stock insuficiente, operación guardada y persistencia no disponible. Las cantidades no bajan de cero. En móvil la tabla se desplaza en su región.

Hitos: modificación del umbral y trazabilidad completa; historial filtrable y paginado; navegación de teclado y lector de pantalla en Android. Referencia: [patrones de tabla Carbon](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines).

**05 / Copia de seguridad:** inventario → descargar JSON o seleccionar copia → validación → diálogo con conteos actuales y nuevos → cancelar o reemplazar. Cancelar recibe el foco primero; Escape cancela y el foco vuelve al selector. El error se anuncia fuera del diálogo y no reemplaza el inventario. El archivo portátil tiene la marca `estante-vivo` y la versión 1; no cambia el esquema de almacenamiento local ni la lista parcial que muestra el panel.

**04 / Historial de movimientos:** selectores nativos por producto y tipo y fechas locales opcionales (ambos días incluidos) → aviso y descarga deshabilitada si el rango es inválido → conteo y unidades del resultado → lista incremental en grupos de 12 → CSV local de todas las coincidencias. El foco pasa a la primera fila nueva al ampliar. Si no hay coincidencias, se explica por qué y se deshabilita la descarga. La vista y el CSV provienen del mismo filtro; la copia JSON sigue siendo independiente.

**Edición de producto:** fila de inventario → diálogo con código informativo → nombre, ubicación y umbral → guardar o cancelar. El foco inicia en el nombre y vuelve a la fila o al buscador si el filtro la oculta. Se rechaza una edición basada en una copia desactualizada del inventario. No se cambian existencias ni registros de movimientos ni el formato de respaldo.

**Reposición:** inventario → abrir Plan de reposición con ratón o teclado → ver total y lista ordenada por déficit, con código y ubicación. El estado distingue almacén vacío, sin faltantes y justo en el umbral. El resumen se actualiza al guardar cambios, cargar el ejemplo o restaurar; no depende de los filtros. La lista acepta nombres largos sin desbordar la vista y no guarda un nuevo dato. Hito verificado con cantidades límite, empate por código y flujo móvil/escritorio.

**Existencias por ubicación:** inventario → abrir el resumen con teclado o ratón → leer referencias, total de unidades y cuántas referencias tienen alerta. La agrupación usa texto NFC y los totales enteros son exactos. Vista independiente de filtros, sin escritura nueva ni exportación. Usa la misma presentación de reposición y permite nombres largos sin desborde.

**Descarga del plan:** botón secundario al final de la lista. Usa exactamente los faltantes visibles del plan completo y mantiene el orden; se deshabilita cuando no hay faltantes. El CSV local incluye encabezados en español, codificación UTF-8 y texto neutralizado para hojas de cálculo. No guarda cambios ni envía compras.

**Filtro por ubicación:** selector nativo en Inventario, con ubicaciones vigentes en el mismo orden y agrupación del resumen. Combina selección exacta con texto y alerta, anuncia el conteo y conserva el estado vacío existente. Si la ubicación desaparece, vuelve a Todas las ubicaciones. Solo afecta la tabla y no se guarda.

**Exportación de existencias:** Inventario → búsqueda/ubicación/alerta → conteo y tabla → descarga local de esas mismas filas en su orden. Sin coincidencias, el botón queda deshabilitado. Comparte el formateador CSV con los otros reportes; no altera estado, movimientos ni respaldo.

**Orden de existencias:** selector accesible de orden de alta, nombre o unidades en ambos sentidos. El encabezado activo comunica la dirección a lectores de pantalla y el foco permanece en el selector. La tabla y su CSV comparten los mismos filtros y orden estable; no cambian el historial, la reposición ni la copia JSON. Probar dos anchos, teclado y archivo descargado.

**Movimientos por producto:** Historial → filtros existentes → detalle plegable → tabla con encabezados y región enfocables → CSV agregado. Huecos de fecha o filtros sin coincidencias no generan un archivo. La tabla renderiza hasta 12 filas (primero las referencias con más actividad); el CSV incluye todas, con enteros exactos y neutralización de fórmulas en texto. El neto del período no equivale al stock. Probar teclado, modos móvil/escritorio, estado vacío y coherencia de la descarga sin cambiar el inventario.
