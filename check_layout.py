"""本机服务启动后运行，不调用模型。"""
from playwright.sync_api import sync_playwright

sizes = [(320, 640), (375, 812), (600, 800), (601, 800), (768, 1024), (960, 700), (961, 700), (1024, 768), (1130, 900), (1131, 900), (1360, 850), (1440, 960)]
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.goto('http://127.0.0.1:18753/', wait_until='networkidle')
    errors = set()
    for k in page.locator('[data-type]').evaluate_all('nodes=>nodes.map(b=>b.dataset.type)'):
        page.locator(f'[data-type="{k}"]').evaluate('b=>b.click()')
        if k in ('track', 'box'):
            page.wait_for_selector('[data-file]')
        if k == 'extract':
            page.click('#pdfDemo')
            page.wait_for_selector('#pages')
        if k == 'choice':
            page.set_input_files('#file', {'name': 'verylongfilename'*10+'.png', 'mimeType':'image/png', 'buffer':open('elephants.jpg','rb').read()})
            page.wait_for_selector('[data-file]')
        page.locator('#advanced').evaluate('e=>e.open=true')
        page.focus('#state')
        for width, height in sizes:
            page.set_viewport_size({'width':width, 'height':height})
            problems = page.evaluate('''() => {
              const issues = [];
              const rect = el => el.getBoundingClientRect();
              const input = document.querySelector('#state'), upload = document.querySelector('#upload');
              if (upload && rect(upload).top - rect(input).bottom < 12) issues.push('附件间距');
              for (const el of document.querySelectorAll('html,header,.title,h1,.bar,#tabs,section,#editor,.option,.files,#result,.winner,footer')) {
                if (el.scrollWidth > el.clientWidth + 1) issues.push(el.id||el.className||el.tagName);
              }
              const controls = [...document.querySelectorAll('main button,main input,textarea,select,summary')].filter(e=>e.offsetWidth);
              for(const el of controls){
                const a=rect(el);
                for(const other of controls){
                  if(el===other)continue;
                  const b=rect(other);
                  if(a.left<b.right+4 && b.left<a.right+4 && a.top<b.bottom+4 && b.top<a.bottom+4) issues.push((el.id||el.className)+' / '+(other.id||other.className));
                }
              }
              return issues;
            }''')
            for problem in problems:
                errors.add((width,k,problem))
    browser.close()
    print('布局问题：', sorted(errors)[:30], '总数',len(errors))
    assert not errors
