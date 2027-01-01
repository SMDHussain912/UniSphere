"""Run with a production web build and loopback MongoDB, like learning.py."""
import os
from learning import BASE, ROOT, service, sync_playwright, expect


def exercise_orbit(browser, width, name):
    page = browser.new_page(viewport={'width': width, 'height': 820},
                            reduced_motion='reduce' if width == 360 else 'no-preference')
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda error: errors.append(error))
    page.add_init_script("""window.AudioContext = class extends AudioContext {
        constructor() {super(); window.engine = this}
    }""")
    page.goto(BASE)
    if width == 360:
        page.get_by_label('Explore all pages').filter(visible=True).click()
        page.get_by_label('Search', exact=True).fill('Orbit Run')
        page.keyboard.press('Enter')
    else:
        page.get_by_role('link', name='Play Orbit Run').click()
    page.wait_for_url('**/orbit.html')
    el = lambda name: page.locator('#' + name)
    expect(el('flight')).to_be_visible()
    expect(el('name')).to_have_text('First light')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    el('yaw').focus()
    page.keyboard.press('ArrowRight')
    expect(el('yaw')).to_have_value('-17')
    el('flat').click()
    expect(el('flight')).to_be_hidden()
    el('center').click()
    expect(el('yaw')).to_have_value('0')
    el('sound').click()
    page.wait_for_function("window.engine?.state === 'running'")
    el('sound').click()
    expect(el('sound')).to_have_text('Sound off')
    page.keyboard.press('ArrowUp')
    el('step').click()
    expect(el('meter')).to_contain_text('1 / 2')
    el('back').click()
    expect(el('meter')).to_contain_text('0 / 2')
    el('daily').click()
    page.keyboard.type('LT')
    el('speed').select_option('920')
    el('play').click()
    el('play').click()
    expect(el('status')).to_contain_text('Paused')
    page.reload()
    el('daily').click()
    expect(el('size')).to_have_text('2/32')
    page.goto(BASE)
    page.get_by_role('link', name='Cargo Lab · Python').click()
    expect(el('name')).to_have_text('First dispatch')
    # Straight-on projection places bays a and c symmetrically about the center.
    page.locator('#turn').evaluate("e => {e.value=0; e.dispatchEvent(new Event('input'))}")
    box = el('dock').bounding_box()
    scale = min(box['width']/8.95, box['height']/4.95)
    for direction in (-1, 1):
        page.mouse.click(box['x'] + box['width']/2 + direction*2.55*scale,
                         box['y'] + box['height']/2 + 1.015*scale)
    expect(el('code')).to_have_value('c.append(a.pop())')
    el('run').click()
    expect(el('xp')).to_have_text('25 XP')
    page.reload()
    expect(el('name')).to_have_text('Flip the manifest')
    page.goto(BASE + '#/login')
    page.locator('.captcha-img').wait_for()
    page.locator('input[type=email]').fill(name + '@example.com')
    page.locator('input[type=password]').fill('LocalTest123!')
    page.locator('.captcha-input').fill('TEST')
    page.get_by_role('button', name='Login', exact=True).click()
    page.get_by_role('link', name='Orbit Run').first.wait_for()
    page.goto(BASE + 'orbit.html')
    expect(el('save')).to_have_text('Campaign synced')
    expect(el('xp')).to_have_text('0 XP')
    expect(el('size')).to_have_text('0/32')
    api = BASE + 'api/v1/orbit'
    snapshot = page.request.get(api).json()
    pilot = snapshot['pilot']
    campus = api + '/campus'
    blank = [-1] * 10
    sync = lambda days: page.request.post(campus, data={'pilot': pilot, 'days': days})
    assert sync(blank).json()['days'] == blank
    assert page.request.post(campus, data={'pilot': 'other', 'days': blank}).status == 403
    for invalid in ([], [True] * 10, [999999999] * 10, [-2] * 10):
        assert sync(invalid).status == 400
    assert sync([100] + blank[1:]).json()['days'][0] == 100
    assert sync([80, 90] + blank[2:]).json()['days'][:2] == [100, 90]
    assert sync(blank).json()['days'][:2] == [100, 90]
    assert page.request.get(api).json()['xp'] == snapshot['xp']
    post = lambda **body: page.request.post(api, data={'pilot': pilot, **body})
    assert post(mission=0, code='D', stars=3).status == 422
    assert post(mission=0, code='FFF').status == 422
    assert post(mission=1, code='FFFLFFF').status == 409
    assert post(boss=0, choices=[1, 2, 0]).status == 409
    el('speed').select_option('230')
    for code in ['FFFF', 'FFFLFFF']:
        page.keyboard.type(code)
        el('play').click()
        expect(el('status')).to_contain_text('Perfect flight')
        expect(el('save')).to_have_text('Campaign synced')
        if code == 'FFFF':
            el('play').click()
    assert post(boss=0, choices=[0, 0, 0]).status == 422
    el('battle').click()
    for i, choice in enumerate('120'):
        page.locator('#patch select').nth(i).select_option(index=int(choice))
        expect(page.locator('#patch select').nth(i)).to_have_value(choice)
    el('testpatch').click()
    expect(el('bossResult')).to_contain_text('Badge earned')
    el('testpatch').click()
    el('closemap').click()
    expect(el('save')).to_have_text('Campaign synced')
    assert post(mission=1, code='LRFFFLFFF').json()['xp'] == 100
    page.reload()
    expect(el('xp')).to_have_text('100 XP')
    expect(el('name')).to_have_text('The switchback')
    assert page.evaluate("localStorage.getItem('uni.orbit.v1')") in (None, '[0,0,0,0,0,0,0,0]')
    assert post(mission=2, code='FFRFFFFLFF').json()['xp'] == 130
    page.reload()
    expect(el('name')).to_have_text('Twin engines')
    page.keyboard.type('DD')
    el('speed').select_option('920')
    el('play').click()
    el('play').click()
    expect(el('status')).to_contain_text('Paused')
    el('step').click()
    expect(el('meter')).to_contain_text('1 / 3')
    el('back').click()
    expect(el('meter')).to_contain_text('0 / 3')
    # Shared pilot XP, locked dispatches and a failed save retried after reload.
    assert post(dispatch=1, code='a.reverse()').status == 409
    assert post(dispatch=0, code='c.append(b.pop())').status == 422
    page.goto(BASE + 'cargo.html')
    expect(el('xp')).to_have_text('130 XP')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    expect(el('name')).to_have_text('First dispatch')
    el('turn').focus()
    page.keyboard.press('ArrowRight')
    expect(el('turn')).to_have_value('-22')
    el('center').click()
    expect(el('turn')).to_have_value('-23')
    el('run').click()
    expect(el('status')).to_contain_text('still needs')
    el('back').click()
    expect(el('current')).to_contain_text('AB')
    el('insert').click()
    expect(el('code')).to_have_value('c.append(a.pop())')
    page.route('**/api/v1/orbit', lambda route: route.abort(), times=1)
    el('run').click()
    expect(el('retry')).to_be_visible()
    page.reload()
    expect(el('xp')).to_have_text('155 XP')
    expect(el('save')).to_have_text('Campaign synced')
    assert post(dispatch=0, code='c.append(a.pop())').json()['xp'] == 155
    page.reload()
    expect(el('name')).to_have_text('Flip the manifest')
    el('code').fill('a.reverse()')
    el('code').press('Control+Enter')
    expect(el('save')).to_have_text('Campaign synced')
    el('next').click()
    el('code').fill('for i in range(4):\n    b.append(a.pop())')
    el('step').click()
    expect(el('status')).to_contain_text('Pass 1')
    el('back').click()
    el('run').click()
    expect(el('status')).to_contain_text('Dispatch complete')
    expect(el('save')).to_have_text('Campaign synced')
    page.goto(BASE + 'orbit.html')
    expect(el('xp')).to_have_text('205 XP')
    assert not errors, errors
    page.context.close()
    print('Orbit passed at', width)


if __name__ == '__main__':
    with service(['node', 'tests/browser/server.js'], ROOT, 'http://127.0.0.1:3000/api/v1/courses'), \
         service(['node', 'node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--strictPort'], ROOT / 'Frontend', BASE), \
         sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        exercise_orbit(browser, 1360, 'learner')
        exercise_orbit(browser, 360, 'second')
        browser.close()
