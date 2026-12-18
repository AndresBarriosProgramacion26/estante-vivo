"""End-to-end export/restore on a fresh local web origin."""
import csv
import json
import os
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


@contextmanager
def serve():
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{server.server_port}"
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


with serve() as url, sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"]
    )
    context = browser.new_context(
        viewport={"width": int(os.getenv("VIEWPORT_WIDTH", "390")), "height": 900},
        timezone_id="America/Bogota",
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.locator("#locations summary").press("Enter")
    expect(page.locator("#location-summary")).to_contain_text("Aún no hay ubicaciones")
    page.locator("#replenishment summary").press("Enter")
    expect(page.locator("#replenishment-summary")).to_contain_text("Registra un producto")
    page.get_by_role("button", name="Cargar ejemplo").click()
    expect(page.locator("#replenishment-summary")).to_contain_text("2 referencias · 6 u.")
    locations = page.locator("#location-rows li")
    expect(locations).to_have_count(4)
    expect(locations.filter(has_text="A · 02")).to_contain_text("4 u. · 1 por reponer")
    expect(page.locator("#replenishment-summary")).to_contain_text("1 referencia está justo")
    rows = page.locator("#replenishment-rows li")
    expect(rows).to_have_count(2)
    expect(rows.nth(0)).to_contain_text("SOB-04")
    expect(rows.nth(1)).to_contain_text("Faltan 2 u.")
    expect(page.locator("#replenishment-rows")).not_to_contain_text("ETQ-03")
    page.locator("#search").fill("sin coincidencias")
    expect(page.locator("#empty")).to_be_visible()
    expect(rows).to_have_count(2)
    expect(locations).to_have_count(4)
    page.locator("#search").clear()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.locator("#pick").select_option("CIN-02")
    page.get_by_label("Cantidad").fill("2")
    page.get_by_role("button", name="Registrar movimiento").click()
    expect(page.locator("#total")).to_have_text("4")
    expect(page.locator("#moves")).to_have_text("1")
    expect(page.locator("#replenishment-summary")).to_contain_text("1 referencia · 4 u.")
    expect(page.locator("#replenishment-summary")).to_contain_text("2 referencias están justo")
    expect(page.locator("#lows")).to_have_text("3")
    expect(locations.filter(has_text="A · 02")).to_contain_text("6 u. · 1 por reponer")
    original = page.evaluate("localStorage.getItem('estante-vivo-v1')")
    with page.expect_download() as result:
        page.get_by_role("button", name="Descargar copia JSON").press("Enter")
    copy = result.value.path().read_bytes()
    assert result.value.suggested_filename.endswith(".json")
    assert isinstance(json.loads(copy), dict)

    page.get_by_label("Cantidad").fill("1")
    page.get_by_role("button", name="Registrar movimiento").click()
    expect(page.locator("#moves")).to_have_text("2")
    newer = page.evaluate("localStorage.getItem('estante-vivo-v1')")
    assert newer != original

    file = page.locator('#restore-file')
    file.set_input_files({"name": "inválido.json", "mimeType": "application/json", "buffer": b"{"})
    expect(page.locator("#backup-error")).not_to_be_empty()
    expect(page.locator("#moves")).to_have_text("2")
    assert page.evaluate("localStorage.getItem('estante-vivo-v1')") == newer
    file.set_input_files({"name": "copia.json", "mimeType": "application/json", "buffer": copy})
    expect(page.get_by_role("dialog")).to_be_visible()
    expect(page.get_by_role("button", name="Cancelar", exact=True)).to_be_focused()
    page.get_by_role("button", name="Cancelar", exact=True).press("Enter")
    expect(file).to_be_focused()
    assert page.evaluate("localStorage.getItem('estante-vivo-v1')") == newer
    file.set_input_files({"name": "copia.json", "mimeType": "application/json", "buffer": copy})
    expect(page.get_by_role("dialog")).to_be_visible()
    page.get_by_role("button", name="Reemplazar inventario").press("Enter")
    expect(page.locator("#backup-status")).to_contain_text("Copia restaurada")
    expect(page.locator("#moves")).to_have_text("1")
    assert json.loads(page.evaluate("localStorage.getItem('estante-vivo-v1')")) == json.loads(original)
    page.reload()
    expect(page.locator("#moves")).to_have_text("1")
    expect(page.locator("#total")).to_have_text("4")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    file.set_input_files({"name": "copia.json", "mimeType": "application/json", "buffer": copy})
    expect(page.get_by_role("dialog")).to_be_visible()
    other = page.context.new_page()
    other.goto(url)
    other.locator("#pick").select_option("CIN-02")
    other.get_by_label("Cantidad").fill("3")
    other.get_by_role("button", name="Registrar movimiento").click()
    expect(other.locator("#moves")).to_have_text("2")
    other.close()
    page.get_by_role("button", name="Reemplazar inventario").press("Enter")
    expect(page.locator("#backup-error")).to_contain_text("otra pestaña")
    page.reload()
    expect(page.locator("#moves")).to_have_text("2")
    export = page.get_by_role("button", name="Descargar historial CSV")
    for _ in range(13):
        page.locator("#pick").select_option("CAJ-01")
        page.get_by_label("Cantidad").fill("1")
        page.get_by_role("button", name="Registrar movimiento").click()
    page.get_by_label("Filtrar historial por producto").select_option("CAJ-01")
    expect(page.locator("#history-summary")).to_contain_text("13 u. de entrada")
    expect(page.locator("#history li")).to_have_count(12)
    with page.expect_download() as result:
        export.press("Enter")
    assert result.value.suggested_filename == "estante-vivo-movimientos.csv"
    with result.value.path().open(encoding="utf-8-sig", newline="") as handle:
        records = list(csv.DictReader(handle))
    assert len(records) == 13 and all(row["Código"] == "CAJ-01" and row["Cantidad"] == "1" for row in records)
    page.get_by_role("button", name="Mostrar 12 más").press("Enter")
    expect(page.locator("#history li")).to_have_count(13)
    expect(page.locator("#history li").last).to_be_focused()
    page.get_by_label("Filtrar historial por tipo").select_option("salida")
    expect(page.locator("#nomovement")).to_contain_text("con estos filtros")
    expect(export).to_be_disabled()
    expect(page.locator("#moves")).to_have_text("15")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    editor = page.get_by_role("dialog",name="Editar producto")
    edit_button = page.get_by_role("button",name="Editar producto CAJ-01")
    edit_button.press("Enter")
    expect(editor.get_by_label("Nombre del producto")).to_be_focused()
    before_edit = json.loads(page.evaluate("localStorage.getItem('estante-vivo-v1')"))
    editor.get_by_label("Nombre del producto").fill("Caja editada")
    editor.get_by_label("Ubicación del producto").fill("Pasillo 2")
    editor.get_by_label("Umbral de reposición").fill("99")
    editor.get_by_role("button",name="Guardar cambios del producto").press("Enter")
    expect(editor).to_be_hidden()
    expect(edit_button).to_be_focused()
    expect(page.locator("#products")).to_contain_text("Caja editada")
    page.locator("#locations summary").press("Enter")
    expect(locations.filter(has_text="Pasillo 2")).to_contain_text("37 u. · 1 por reponer")
    expect(locations.filter(has_text="A · 01")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    after_edit = json.loads(page.evaluate("localStorage.getItem('estante-vivo-v1')"))
    assert before_edit["movements"] == after_edit["movements"]
    assert before_edit["products"][0]["stock"] == after_edit["products"][0]["stock"]
    assert before_edit["products"][0]["sku"] == after_edit["products"][0]["sku"]
    expect(page.locator("#lows")).to_have_text("3")
    edit_button.press("Enter")
    editor.get_by_label("Nombre del producto").fill("No guardar")
    other = page.context.new_page()
    other.goto(url)
    other.locator("#pick").select_option("CAJ-01")
    other.get_by_label("Cantidad").fill("1")
    other.get_by_role("button",name="Registrar movimiento").press("Enter")
    expect(other.locator("#moves")).to_have_text("16")
    other.close()
    editor.get_by_role("button",name="Guardar cambios del producto").press("Enter")
    expect(editor.get_by_role("alert")).to_contain_text("otra pestaña")
    editor.press("Escape")
    expect(editor).to_be_hidden()
    page.reload()
    expect(page.locator("#products")).to_contain_text("Caja editada")
    expect(page.locator("#moves")).to_have_text("16")
    page.evaluate("""() => {
      const key='estante-vivo-v1', data=JSON.parse(localStorage.getItem(key));
      const samples=['2026-12-17T04:59:59.000Z','2026-12-17T05:00:00.000Z',
        '2026-12-18T04:59:59.000Z','2026-12-18T05:00:00.000Z'];
      data.movements=data.movements.slice(0,4).map((m,i)=>({...m,at:samples[i]}));
      localStorage.setItem(key,JSON.stringify(data));
    }""")
    page.reload()
    storage_before_dates = page.evaluate("localStorage.getItem('estante-vivo-v1')")
    start = page.get_by_label("Desde (inclusive)")
    end = page.get_by_label("Hasta (inclusive)")
    end.fill("2026-12-16")
    expect(page.locator("#history li")).to_have_count(1)
    start.fill("2026-12-17")
    expect(page.locator("#history-error")).to_contain_text("fecha inicial")
    expect(end).to_have_attribute("aria-invalid", "true")
    expect(export).to_be_disabled()
    end.fill("2026-12-17")
    expect(page.locator("#history-error")).to_be_empty()
    expect(start).to_have_attribute("aria-invalid", "false")
    expect(page.locator("#history li")).to_have_count(2)
    with page.expect_download() as result:
        export.press("Enter")
    with result.value.path().open(encoding="utf-8-sig", newline="") as handle:
        date_rows = list(csv.DictReader(handle))
    assert {r["Fecha UTC"] for r in date_rows} == {
        "2026-12-17T05:00:00.000Z", "2026-12-18T04:59:59.000Z"
    }
    end.fill("")
    expect(page.locator("#history li")).to_have_count(3)
    assert page.evaluate("localStorage.getItem('estante-vivo-v1')") == storage_before_dates
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.set_viewport_size({"width": 1280, "height": 900})
    page.locator("#replenishment summary").press("Enter")
    expect(page.locator("#replenishment-summary")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    for width in (390, 1280):
        plan = browser.new_page(viewport={"width": width, "height": 844})
        plan.on("pageerror", lambda error: errors.append(str(error)))
        plan.goto(url)
        plan.locator("#replenishment summary").press("Enter")
        download = plan.get_by_role("button", name="Descargar plan CSV")
        expect(download).to_be_disabled()
        snapshot = plan.get_by_role("button", name="Descargar inventario filtrado CSV")
        expect(snapshot).to_be_disabled()
        plan.get_by_role("button", name="Cargar ejemplo").click()
        storage_before_filters = plan.evaluate("localStorage.getItem('estante-vivo-v1')")
        order = plan.get_by_label("Orden del inventario")
        header = plan.get_by_role("columnheader", name="Stock", exact=True)
        order.press("End")
        expect(order).to_be_focused()
        expect(header).to_have_attribute("aria-sort", "descending")
        expect(plan.locator("#products th small")).to_have_text(["CAJ-01", "ETQ-03", "CIN-02", "SOB-04"])
        order.press("ArrowUp")
        expect(header).to_have_attribute("aria-sort", "ascending")
        expect(plan.locator("#products th small")).to_have_text(["SOB-04", "CIN-02", "ETQ-03", "CAJ-01"])
        plan.get_by_label("Solo por reponer").check()
        with plan.expect_download() as sorted_output:
            snapshot.press("Enter")
        with sorted_output.value.path().open(encoding="utf-8-sig", newline="") as stream:
            assert [r["Código"] for r in csv.DictReader(stream)] == ["SOB-04", "CIN-02", "ETQ-03"]
        plan.get_by_label("Solo por reponer").uncheck()
        order.press("Home")
        expect(plan.locator("#products th small")).to_have_text(["CAJ-01", "CIN-02", "ETQ-03", "SOB-04"])
        location = plan.get_by_label("Ubicación del inventario")
        location.press("Home")
        location.press("ArrowDown")
        expect(location).to_have_value("A · 01")
        expect(plan.locator("#stock-count")).to_have_text("Mostrando 1 de 4 referencias.")
        expect(plan.locator("#products tr")).to_contain_text("CAJ-01")
        plan.get_by_label("Solo por reponer").check()
        expect(plan.locator("#stock-count")).to_have_text("Mostrando 0 de 4 referencias.")
        expect(plan.locator("#empty")).to_be_visible()
        expect(snapshot).to_be_disabled()
        plan.get_by_label("Solo por reponer").uncheck()
        assert plan.evaluate("localStorage.getItem('estante-vivo-v1')") == storage_before_filters
        plan.get_by_role("button",name="Editar producto CAJ-01").click()
        plan.get_by_label("Ubicación del producto").fill("C · 99")
        plan.get_by_role("button",name="Guardar cambios del producto").press("Enter")
        expect(location).to_have_value("")
        expect(plan.locator("#stock-count")).to_have_text("Mostrando 4 de 4 referencias.")
        location.select_option("C · 99")
        plan.get_by_label("Buscar").fill("CAJ-01")
        expect(plan.locator("#products tr")).to_have_count(1)
        expect(plan.locator("#replenishment-rows li")).to_have_count(2)
        before = plan.evaluate("localStorage.getItem('estante-vivo-v1')")
        with plan.expect_download() as stock_output:
            snapshot.press("Enter")
        assert stock_output.value.suggested_filename == "estante-vivo-inventario.csv"
        with stock_output.value.path().open(encoding="utf-8-sig", newline="") as stream:
            records = list(csv.DictReader(stream))
        assert len(records) == 1
        assert records[0] == {"Código": "CAJ-01", "Producto": "Caja kraft mediana",
                              "Ubicación": "C · 99", "Stock": "24", "Mínimo": "5",
                              "Estado": "Suficiente"}
        with plan.expect_download() as output:
            download.press("Enter")
        assert output.value.suggested_filename == "estante-vivo-reposicion.csv"
        with output.value.path().open(encoding="utf-8-sig", newline="") as stream:
            records = list(csv.DictReader(stream))
        assert [(r["Código"], r["Faltan"]) for r in records] == [("SOB-04", "4"), ("CIN-02", "2")]
        assert list(records[0]) == ["Código", "Producto", "Ubicación", "Stock", "Mínimo", "Faltan"]
        assert plan.evaluate("localStorage.getItem('estante-vivo-v1')") == before
        for sku, amount in (("SOB-04", "4"), ("CIN-02", "2")):
            plan.locator("#pick").select_option(sku)
            plan.get_by_label("Cantidad").fill(amount)
            plan.get_by_role("button", name="Registrar movimiento").press("Enter")
        expect(download).to_be_disabled()
        expect(plan.locator("#replenishment-summary")).to_contain_text("No faltan unidades")
        assert plan.evaluate("document.documentElement.scrollWidth === innerWidth")
        plan.close()
    with browser.new_context(viewport={"width": int(os.getenv("VIEWPORT_WIDTH", "390")), "height": 900},
                             timezone_id="America/Bogota") as grouped_context:
        grouped = grouped_context.new_page()
        grouped.on("pageerror", lambda error: errors.append(str(error)))
        grouped.goto(url)
        grouped.get_by_role("button", name="Cargar ejemplo").click()
        grouped.evaluate('''() => {
          const key='estante-vivo-v1';
          const data=JSON.parse(localStorage.getItem(key));
          const example=data.products[0];
          data.products=Array.from({length:13},(_,i)=>({...example,sku:'TEST-'+i,name:'Producto ficticio '+i,stock:9}));
          data.movements=data.products.map(p=>({sku:p.sku,quantity:1,type:'salida',at:'2026-12-02T15:00:00.000Z'}));
          localStorage.setItem(key,JSON.stringify(data));
        }''')
        grouped.reload()
        expect(grouped.locator("#moves")).to_have_text("13")
        grouped.locator("#history-products summary").press("Enter")
        expect(grouped.locator("#history-products summary")).to_be_focused()
        rows = grouped.locator("#history-product-rows tr")
        expect(rows).to_have_count(12)
        expect(grouped.locator("#history-products-count")).to_contain_text("12 de 13")
        summary_download = grouped.locator("#history-products-download")
        before_summary = grouped.evaluate("localStorage.getItem('estante-vivo-v1')")
        with grouped.expect_download() as out:
            summary_download.press("Enter")
        assert out.value.suggested_filename == "estante-vivo-movimientos-por-producto.csv"
        with out.value.path().open(encoding="utf-8-sig", newline="") as stream:
            records = list(csv.DictReader(stream))
        assert len(records) == 13
        assert records[-1] == {"Código":"TEST-12","Producto":"Producto ficticio 12","Movimientos":"1",
                               "Entradas":"0","Salidas":"1","Neto":"-1"}
        more = grouped.get_by_role("button", name="Mostrar 12 productos más")
        more.press("Enter")
        expect(rows).to_have_count(13)
        expect(rows.nth(12).get_by_role("rowheader")).to_be_focused()
        expect(more).to_be_hidden()
        expect(grouped.locator("#history-products-count")).to_have_text("13 productos con movimientos.")
        with grouped.expect_download() as expanded:
            summary_download.press("Enter")
        assert expanded.value.path().read_bytes() == out.value.path().read_bytes()
        grouped.locator("#history-type").select_option("salida")
        expect(rows).to_have_count(12)
        expect(more).to_be_visible()
        grouped.locator("#history-type").select_option("entrada")
        expect(summary_download).to_be_disabled()
        expect(grouped.locator("#history-products-region")).to_be_hidden()
        expect(more).to_be_hidden()
        grouped.locator("#history-type").select_option("salida")
        grouped.locator("#history-sku").select_option("TEST-12")
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text("TEST-12")
        grouped.locator("#history-from").fill("2026-12-03")
        grouped.locator("#history-to").fill("2026-12-02")
        expect(summary_download).to_be_disabled()
        expect(grouped.locator("#history-products-count")).to_contain_text("Corrige las fechas")
        assert grouped.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert grouped.evaluate("localStorage.getItem('estante-vivo-v1')") == before_summary
    assert not errors, errors
    browser.close()
    print("Estante Vivo: archivo real, rechazo, cancelación, restauración, historial, reposición CSV y recarga")
