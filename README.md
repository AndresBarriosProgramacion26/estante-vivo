# Estante Vivo
Inventario local de bodega: productos, entradas, salidas, mínimo e historial filtrable. No sincroniza ni sube archivos. El ejemplo es ficticio y no reemplaza datos existentes.

Ejecuta `python3 -m http.server 8000 --bind 127.0.0.1`, abre `http://127.0.0.1:8000` y carga el ejemplo. Corre `node --test` para probar la lógica. [Diseño y evolución](docs/DESIGN.md).

## Copias locales

En **Copia de seguridad → Descargar copia JSON** se guardan todos los productos y todos los movimientos en un archivo de hasta 2 MB. Para restaurar, selecciona el JSON, revisa los conteos y pulsa **Reemplazar inventario**. Se valida el formato antes de mostrar la confirmación. Cancelar o elegir un archivo incompatible no modifica tus datos. Restaura únicamente archivos de confianza: pueden contener información comercial.

Prueba de restauración en navegador: `python tests/smoke.py` (Python con Playwright, Chromium instalado o especificado en `CHROMIUM_PATH`).

## Historial y CSV

Filtra por producto, tipo y fechas, con ambos días incluidos según la hora local del dispositivo. Puedes dejar cualquiera de las fechas vacía. Si el intervalo no es válido, corrígelo antes de descargar. Los totales muestran entradas y salidas de todo el resultado. Se ven 12 al empezar y puedes mostrar más sin perder el filtro. **Descargar historial CSV** incluye todas las coincidencias, con fecha UTC, incluso las que aún no ves. El CSV es un reporte: para restaurar usa la copia JSON.

## Editar un producto

En **Inventario**, pulsa **Editar** en la fila para cambiar su nombre, ubicación o umbral. El código, las existencias y el historial no cambian; la alerta de reposición se recalcula. El historial conserva el código y muestra el nombre actual del producto. Si otra pestaña guardó cambios, recarga antes de volver a editar.

## Plan de reposición

En **Inventario → Plan de reposición**, revisa cuántas unidades faltan para llegar al mínimo de cada referencia, ordenadas por la mayor diferencia. El total incluye todo el inventario, no solo las coincidencias de la búsqueda. Estar justo en el mínimo conserva la alerta, pero no suma unidades pendientes. El plan es informativo: no modifica existencias, registra movimientos ni envía pedidos.

Pulsa **Descargar plan CSV** para llevarte el código, el producto, la ubicación, el stock, el mínimo y las unidades faltantes, en el mismo orden de la lista. No se crea un archivo si no faltan unidades. Para conservar ceros iniciales en el código, importa esa columna como texto en tu hoja de cálculo. El CSV no se puede usar para restaurar.

## Existencias por ubicación

En **Inventario → Existencias por ubicación**, consulta referencias, unidades y alertas de reposición de cada ubicación. Incluye el inventario completo sin importar los filtros. Las ubicaciones se agrupan por el mismo texto (con la misma ortografía y uso de mayúsculas) y el resumen se actualiza tras guardar movimientos, editar o restaurar datos.

Usa **Ubicación del inventario** para ver una sola ubicación. El selector se combina con Buscar y Solo por reponer, y muestra cuántas referencias coinciden. No cambia los totales, la reposición, el historial ni las copias. Si se edita o restaura el último producto de la ubicación seleccionada, vuelve a mostrar todas las ubicaciones.

## Exportar existencias

**Descargar inventario filtrado CSV** guarda una fila por referencia visible con código, nombre, ubicación, stock, mínimo y estado. Combina los filtros actuales; quítalos para exportar todo. Si no hay coincidencias, se deshabilita. No guarda cambios ni sustituye la copia JSON. Para conservar los ceros iniciales, importa el código como texto.

## Ordenar el inventario

En **Orden del inventario**, muestra las referencias por nombre o por cantidad de stock, de menor a mayor o al revés. Los empates conservan el orden original. Busca y filtra como siempre: el CSV de existencias respeta el orden y los filtros de la tabla. **Registro original** recupera el orden de alta sin modificar movimientos, datos ni copias.

## Resumir movimientos por producto

Abre **Historial de movimientos → Movimientos por producto**. Para cada referencia calcula el número de movimientos, entradas, salidas y el neto (entradas menos salidas) con los filtros activos. El neto no incluye el stock inicial y no representa las existencias disponibles. La tabla empieza con hasta 12 referencias. Puedes mostrar más con el teclado; conservas el filtro y el foco pasa a la primera referencia nueva. El orden sigue siendo de mayor a menor número de movimientos. **Descargar resumen por producto CSV** incluye todas las referencias del resultado; no cambia el CSV de movimientos individuales, la copia JSON ni los datos.
