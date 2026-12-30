"""验证组合表单；仅用下方内置示例调用官方接口。"""
import json
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 375, 'height': 860})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://127.0.0.1:18753/', wait_until='networkidle')
    page.locator('[data-type=batch]').evaluate('button => button.click()')
    cards = page.locator('.question-card')
    expect(cards).to_have_count(2)
    cards.nth(1).get_by_role('button', name='复制').click()
    expect(cards).to_have_count(3)
    expect(cards.nth(2).get_by_label('问题指令')).to_have_value('主要诉求是什么？')
    expect(cards.nth(2).get_by_label('标签名').first).to_have_value('换货')
    cards.nth(2).get_by_role('button', name='上移').click()
    expect(cards.nth(1).get_by_label('题目编号')).to_have_value('q3')
    cards.nth(2).get_by_role('button', name='删除', exact=True).click()
    cards.nth(1).get_by_label('题型').select_option('extract')
    cards.nth(1).get_by_label('问题指令').fill('金额是多少？')
    cards.nth(1).get_by_label('题目编号').fill('amount')
    cards.nth(0).get_by_label('本地判定阈值').fill('1')
    page.locator('#state').fill('客户今天申请退款，金额为 129 元。')
    page.locator('[data-tab=req]').click()
    req = json.loads(page.locator('#result pre').inner_text())
    assert list(req['questions']) == ['urgent', 'amount']
    cards.nth(1).get_by_label('题目编号').fill('urgent')
    expect(page.locator('#result')).to_contain_text('编号不能重复')
    cards.nth(1).get_by_label('题目编号').fill('amount')
    page.locator('#advanced').evaluate('element => element.open = true')
    page.locator('#editRaw').click()
    assert json.loads(page.locator('#json').input_value()) == req
    page.locator('#json').fill('{}')
    page.locator('#back').click()
    expect(cards.nth(1).get_by_label('问题指令')).to_have_value('金额是多少？')

    def run():
        with page.expect_response('**/systemone', timeout=80000) as call:
            page.locator('#run').click()
        assert call.value.ok, call.value.text()
        expect(page.locator('#result article').first).to_be_visible()
        return call.value.request.post_data_json

    assert run() == req
    expect(page.locator('#result')).to_contain_text('阈值 1')
    page.locator('#inputMode').select_option('batch')
    page.locator('#state').fill('客户今天申请退款，金额为 129 元。\n客户明天申请退款，金额为 50 元。')
    batch = run()
    assert list(batch['states']) == ['s1', 's2']
    assert all(row['questions'] == req['questions'] for row in batch['states'].values())
    expect(page.locator('#result article')).to_have_count(4)

    page.locator('#inputMode').select_option('single')
    page.locator('#state').fill('这间客房禁止携带宠物。每晚 129 元。')
    cards.nth(0).get_by_label('题型').select_option('verify')
    page.locator('#answer').fill('客房允许携带宠物。')
    cards.nth(1).get_by_label('问题指令').fill('客房每晚价格是多少？')
    verify = run()
    assert verify['state']['answer'] and verify['roles']['context'] == 'context'
    expect(page.locator('#result article')).to_have_count(2)

    page.locator('#state').fill('动物园里的两头大象。')
    cards.nth(0).get_by_label('题型').select_option('box')
    cards.nth(0).get_by_label('要找的目标').fill('小象')
    cards.nth(1).get_by_label('题型').select_option('noul')
    cards.nth(1).get_by_label('问题指令').fill('画面里有大象吗？')
    page.locator('#file').set_input_files('elephants.jpg')
    expect(page.locator('[data-file]')).to_have_count(1)
    image = run()
    assert len(image['images']) == 1 and list(image['questions']) == ['urgent', 'amount']
    expect(page.locator('.stage i')).to_have_count(1)
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    assert not errors, errors
    browser.close()
    print('通过：卡片编辑、复制、排序、JSON 往返；单份、多行、混合核验、图片组合均通过官方请求。')
