"""Optional UI regression checks. Requires Playwright for Python and Chromium."""
import csv
import io
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def check_csv(page):
    # A country export must also include peers present in only one direction.
    downloads = []
    for view in ('in', 'out', 'diff'):
        page.click('#' + view)
        if view == 'out':
            page.click('#all')  # A single displayed year must not restrict the file.
        with page.expect_download() as event:
            page.click('#csv')
        download = event.value
        assert download.suggested_filename == 'UN-mentions-bilateral-JPN-1946-2026.csv'
        downloads.append(download.path().read_bytes())
    assert downloads[0] == downloads[1] == downloads[2]
    rows = list(csv.DictReader(io.StringIO(downloads[0].decode('utf-8-sig'))))
    assert {int(r['year']) for r in rows} == set(range(1946, 2027))
    assert len(rows) == len({(r['year'], r['peer']) for r in rows})
    assert all(r['selected'] == 'JPN' and r['selected_ja'] == '日本' for r in rows)
    assert sum(int(r['outgoing']) for r in rows) == 1660
    assert sum(int(r['incoming']) for r in rows) == 1547
    assert any(r['selected_source'] == 'missing' and int(r['incoming']) > 0 for r in rows)
    for r in rows:
        a, b = int(r['outgoing']), int(r['incoming'])
        assert (int(r['total']), int(r['net']), int(r['absolute_difference'])) == (a+b, a-b, abs(a-b))


def check(page):
    page.wait_for_selector('.connection')
    evaluate = page.evaluate
    assert evaluate("aggregate && mode==='diff' && src==='TUV' && sum(counts)===517")
    page.click('#in')
    assert evaluate("mode==='in' && sum(counts)===181")
    def fill(code):
        return evaluate("""code => {
            const shape=document.querySelector('.country[data-uid="'+code+'"]');
            const color=d3.rgb(getComputedStyle(shape).fill);
            return [color.r, color.g, color.b, d3.lab(color).l];
        }""", code)

    # Lower Lab lightness indicates a darker country.
    assert fill('AUS')[2] > fill('AUS')[0] and fill('AUS')[3] < fill('IND')[3]
    page.click('#out')
    assert fill('AUS')[0] > fill('AUS')[2] and fill('CUB')[3] < fill('AUS')[3]
    page.click('#diff')
    assert fill('AUS')[0] > fill('AUS')[2] and fill('FJI')[0] < fill('FJI')[2]
    assert max(fill('BHS')[:3]) - min(fill('BHS')[:3]) < 12
    assert fill('BHS')[3] < fill('BOL')[3]
    # Australia has a larger total but a smaller net gap than the US.
    assert fill('AUS')[3] < fill('USA')[3]
    assert evaluate("d3.lab(strokeFor('AUS')).l > d3.lab(strokeFor('USA')).l")
    assert evaluate("""[...document.querySelectorAll('circle.target')].every(
        dot => dot.getAttribute('fill') === landColor({key:dot.dataset.uid}))""")
    assert evaluate("sum(counts)===517 && sum(sent)===336 && sum(got)===181")
    assert evaluate("edges.length===126 && aggregate")
    for code, total, gap, start, end in [
        ('AUS', 18, 4, 'TUV', 'AUS'),
        ('FJI', 14, -2, 'FJI', 'TUV'),
        ('BHS', 4, 0, None, None),
    ]:
        edge = page.locator(f'.connection[data-uid="{code}"]')
        assert edge.get_attribute('data-count') == str(total)
        assert edge.get_attribute('data-delta') == str(gap)
        assert edge.get_attribute('data-from') == start
        assert edge.get_attribute('data-to') == end
        assert edge.locator('.arr').count() == int(gap != 0)
    assert evaluate("""() => {
        const paths = [...document.querySelectorAll('.connection')];
        const ratios = paths.map(g => +g.querySelector('.route').getAttribute('stroke-width') / g.dataset.count);
        return Math.max(...ratios) - Math.min(...ratios) < 1e-9;
    }""")
    page.click('.row[data-k="AUS"]')
    for key, count in [('both', 18), ('out', 11), ('in', 7)]:
        page.select_option('#filterDirection', key)
        assert page.evaluate('countRows.reduce((v,r)=>v+r.n,0)')==count
        assert page.locator('#countBody .sourceLink').count()==page.locator('#countBody tr').count()
        assert len(set(evaluate("countRows.map(r=>[r.y,r.a,r.b].join('-'))")))==evaluate("countRows.length")
    page.select_option('#filterYear', '2000')
    assert page.locator('#countBody tr').count()==1
    assert page.inner_text('#countBody .countCell')=='3 回'
    assert page.inner_text('#matchCount b')=='3 回'
    assert page.locator('#countBody .sourceLink').get_attribute('href').endswith('AUS_55_2000.txt')
    page.select_option('#filterDirection','out')
    assert page.inner_text('#matchCount b')=='0 回'
    assert page.locator('#countBody .sourceLink').count()==0
    page.keyboard.press('Escape')
    page.click('#en')
    assert page.inner_text('#diff') == 'Difference'
    page.click('#all')
    assert evaluate("year===2000 && !aggregate && sum(counts)===114 && delta('AUS')===-3")
    assert fill('AUS')[2] > fill('AUS')[0]
    for view in ('out', 'in', 'diff'):
        page.click('.origin text')
        assert evaluate('mode') == view
        assert evaluate('year===2000 && !aggregate')

    # Derive the inbound counts independently from the original speaker rows.
    # Check every observed pair and ensure the yearly and cumulative totals agree.
    assert evaluate("""() => {
        for (src of countryIds) {
            aggregate = true;
            measure();
            const totals = counts;
            const gaps = Object.fromEntries(Object.keys(totals).map(k => [k, delta(k)]));
            const annual = {}, balance = {};
            aggregate = false;
            for (year of years) {
                measure();
                for (const k of countryIds) {
                    const a = COUNTS[src]?.[year]?.[k] || 0;
                    const b = COUNTS[k]?.[year]?.[src] || 0;
                    if ((counts[k] || 0) !== a+b || delta(k) !== a-b) return false;
                    if (!a && !b) continue;
                    annual[k] = (annual[k] || 0) + a+b;
                    balance[k] = (balance[k] || 0) + a-b;
                }
            }
            if (Object.keys(totals).length !== Object.keys(annual).length) return false;
            for (const k in annual) if (totals[k] !== annual[k] || gaps[k] !== balance[k]) return false;
        }
        return true;
    }""")


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    handler = partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=which('chromium'))
        try:
            page = browser.new_page(locale='ja-JP', timezone_id='Asia/Tokyo', reduced_motion='reduce')
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            url = f'http://127.0.0.1:{server.server_port}/'
            page.goto(url)
            page.wait_for_selector('.connection')
            assert page.evaluate("src==='JPN' && aggregate && mode==='diff' && sum(counts)===3207")
            assert page.locator('.switch [aria-pressed="true"]').get_attribute('id') == 'diff'
            assert page.locator('.diffLegend').is_visible()
            assert page.evaluate("centerMode==='auto' && centerText(centerMode)==='東京'")
            check_csv(page)
            for view in ('in', 'out', 'diff'):
                page.goto(url + f'?country=us&lang=en&mode={view}&year=2025&center=atlantic')
                page.wait_for_selector('.connection')
                assert page.evaluate("src==='USA' && year===2025 && !aggregate")
                assert page.evaluate('mode') == view
                assert page.evaluate("centerMode==='atlantic' && lang()==='en'")
            page.goto(url + '?country=TUV&lang=ja')
            assert page.evaluate("centerMode==='TV' && centerText(centerMode)==='フナフティ'")
            check(page)
            page.goto(url + '?country=TUV&year=2024&mode=in&lang=en')
            page.evaluate("showTip('AUS', 320, 240, true)")
            assert '1 mention' in page.inner_text('#tooltip.summary')
            page.click('.row[data-k="AUS"]')
            assert page.locator('#countBody .sourceLink').count()==1
            assert page.inner_text('#countBody .countCell')=='1 mention'
            assert page.locator('#countBody mark').count()==0
            page.keyboard.press('Escape')
            fallback = browser.new_page(timezone_id='UTC')
            fallback.goto(url + '?country=INVALID')
            assert fallback.evaluate("src==='TUV' && resolveMode(centerMode)==='atlantic'")
            fallback.close()
            assert not errors, errors
            print('All country pairs, years, directions, widths, annual counts and CSV downloads passed.')
        finally:
            browser.close()
            server.shutdown()
