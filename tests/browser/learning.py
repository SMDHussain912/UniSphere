"""Local regression test. Requires a production web build, MongoDB, Playwright and free ports 3000 and 4173."""
import os
import subprocess
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
BASE = 'http://127.0.0.1:4173/'


@contextmanager
def service(args, cwd, url):
    process = subprocess.Popen(args, cwd=cwd)
    try:
        for _ in range(80):
            if process.poll() is not None:
                raise RuntimeError(f'{args[1]} stopped')
            try:
                with urllib.request.urlopen(url, timeout=1):
                    break
            except OSError:
                time.sleep(.25)
        else:
            raise RuntimeError('Test server startup timed out')
        yield
    finally:
        process.terminate()
        process.wait(timeout=15)


def exercise(browser, width, name):
    page = browser.new_page(viewport={'width': width, 'height': 880}, reduced_motion='reduce')
    page.set_default_timeout(25000)
    expect.set_options(timeout=15000)
    errors = []
    page.on('pageerror', lambda error: errors.append(error))
    page.on('response', lambda r: errors.append((r.status, r.url)) if r.status >= 400 and not (r.status == 401 and r.url.endswith('/auth/me')) else None)
    phone = width < 800
    button = lambda label: page.get_by_role('button', name=label, exact=True)
    page.goto(BASE)
    expect(page.locator('.wb-hero')).to_be_visible()
    for mode, dest in [('Learn', '#/courses'), ('Build', '#/projects'), ('Play', '#/campus')]:
        page.locator('.wb-switch').get_by_role('button', name=mode, exact=True).click()
        expect(page.locator('.wb-cta')).to_have_attribute('href', dest)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.locator('.wb-cta').click()
    expect(page.locator('.u-directory button')).to_have_count(10)
    page.get_by_label('Rotate city').press('ArrowRight')
    expect(page.get_by_label('Rotate city')).to_have_value('35')
    button('Walk in 3D').click()
    if page.evaluate("!!document.createElement('canvas').getContext('webgl')"):
        canvas = page.locator('.g-view canvas')
        expect(page.locator('.g-hud span')).to_have_text('Algorithm tower')
        canvas.focus()
        page.keyboard.down('ArrowRight')
        try:
            expect(page.locator('.g-hud span')).to_have_text('Data vault')
        finally:
            page.keyboard.up('ArrowRight')
        canvas.press('Enter')
        expect(page.locator('.u-dialog h2')).to_have_text('Data vault')
        page.keyboard.press('Escape')
        button('Rain').click()
        expect(page.locator('.g-rain')).to_be_visible()
        button('City map').click()
    else:
        button('Open map').click()
    for i in range(10):
        page.locator('.u-directory button').nth(i).click()
        button('Enter lab').click()
        expect(page.locator('.u-dialog')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.keyboard.press('Escape')
    page.goto(BASE + '#/map')
    expect(page.locator('.satellite')).to_have_count(4)
    page.goto(BASE)
    page.get_by_label('Explore all pages').filter(visible=True).click()
    page.get_by_label('Search', exact=True).fill('Challenges')
    page.keyboard.press('Enter')
    page.locator('a.task').first.click()
    if phone:
        button('Editor').click()
    editor = page.locator('.cm-content')
    def edit(source):
        editor.click()
        page.keyboard.press('Control+a')
        page.keyboard.insert_text(source)
    edit('function countStudyDays() { return 3 }')
    page.reload()
    if phone:
        button('Editor').click()
    expect(editor).to_contain_text('return 3')
    page.get_by_text('Sign in to run').click()
    page.locator('.captcha-img').wait_for()
    page.locator('input[type=email]').fill(name + '@example.com')
    page.locator('input[type=password]').fill('LocalTest123!')
    page.locator('.captcha-input').fill('TEST')
    button('Login').click()
    if phone:
        button('Editor').click()
    expect(editor).to_contain_text('return 3')
    button('Submit').click()
    page.get_by_text('2 of 5 checks passed').wait_for()
    button('Show lesson hint').click()
    page.get_by_text('Try a day with exactly', exact=False).wait_for()
    if phone:
        button('Editor').click()
    edit('function countStudyDays(days, min) { return days.filter(n => n >= min).length }')
    button('Submit').click()
    page.get_by_text('5 of 5 checks passed').wait_for()
    expect(page.get_by_text('Synced', exact=True)).to_have_count(1)
    page.goto(BASE + '#/learn/javascript-fundamentals/m0-l0')
    notes = page.get_by_label('Private notes')
    expect(notes).to_be_enabled()
    expect(notes).to_have_value('')
    notes.fill(name + ' only')
    page.get_by_text('Synced', exact=True).wait_for()
    page.goto(BASE)
    page.get_by_role('link', name='Resume', exact=True).click()
    expect(notes).to_have_value(name + ' only')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    button('Account menu').click()
    button('Sign out').click()
    expect(page.locator('.wb-hero')).to_be_visible()
    expect(notes).to_have_count(0)
    assert not errors, errors
    page.context.close()
    print('Journey passed at', width)


if __name__ == '__main__':
    with service(['node', 'tests/browser/server.js'], ROOT, 'http://127.0.0.1:3000/api/v1/courses'), \
         service(['node', 'node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--strictPort'], ROOT / 'Frontend', BASE), \
         sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        exercise(browser, 1360, 'learner')
        exercise(browser, 360, 'second')
        browser.close()
