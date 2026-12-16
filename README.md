# Estante Vivo
Inventario local de bodega: productos, entradas, salidas, mínimo y último historial. No sincroniza ni sube archivos. El ejemplo es ficticio y no reemplaza datos existentes.

Ejecuta `python3 -m http.server 8000 --bind 127.0.0.1`, abre `http://127.0.0.1:8000` y carga el ejemplo. Corre `node --test` para probar la lógica. [Diseño y evolución](docs/DESIGN.md).

## Copias locales

En **Copia de seguridad → Descargar copia JSON** se guardan todos los productos y todos los movimientos en un archivo de hasta 2 MB, aunque el panel solo muestre los últimos 12. Para restaurar, selecciona el JSON, revisa los conteos y pulsa **Reemplazar inventario**. Se valida el formato antes de mostrar la confirmación. Cancelar o elegir un archivo incompatible no modifica tus datos. Restaura únicamente archivos de confianza: pueden contener información comercial.

Prueba de restauración en navegador: `python tests/smoke.py` (Python con Playwright, Chromium instalado o especificado en `CHROMIUM_PATH`).
