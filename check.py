"""工作台启动并配置环境密钥后执行；仅向官方发送内置示例。"""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1360, 'height': 880})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:18753/', wait_until='networkidle')
    page.wait_for_selector('.winner')
    for width in (375, 768, 1024, 1360):
        page.set_viewport_size({'width': width, 'height': 880})
        if page.evaluate('document.documentElement.scrollWidth > innerWidth'):
            errors.append(f'页面溢出 {width}')
    for k in ['choice', 'set', 'noul', 'score', 'extract', 'span', 'verify', 'relation', 'box', 'track', 'batch', 'pdf']:
        page.click('[data-type="%s"]' % ('extract' if k == 'pdf' else k))
        if k == 'pdf':
            page.click('#pdfDemo')
        if k in ('box', 'track', 'pdf'):
            page.wait_for_selector('[data-file]')
        with page.expect_response(lambda r: r.url.endswith('/systemone'), timeout=80000) as response:
            page.click('#run')
        page.wait_for_function('!document.querySelector("#run").disabled')
        text = page.inner_text('#result')
        print(k, response.value.status, text[:150], flush=True)
        if not response.value.ok or not page.locator('article').count():
            errors.append(k)
        if k in ('box', 'track') and not page.locator('.stage i').count():
            errors.append('无框 ' + k)
    browser.close()
    assert not errors, errors
