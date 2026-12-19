"""Verifica el panel servido por Forgejo con un usuario efímero."""
import os
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:13080'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    page=browser.new_page()
    page.set_default_timeout(10000)
    page.on('response', lambda r: print(r.status,r.url.split('?')[0]) if '/api/v1/' in r.url else None)
    page.on('pageerror',lambda e: print(str(e)))
    page.goto(base+'/user/login')
    page.fill('input[name=user_name]', 'tester')
    page.fill('input[name=password]',os.environ['GF_TEST_PASSWORD'])
    page.press('input[name=password]','Enter')
    page.wait_for_url(lambda url: '/user/login' not in url)
    page.goto(base+'/assets/gitfree/index.html')
    page.wait_for_selector('#login:visible, .repo')
    if page.is_visible('#login'):
        print('Requiere token de lectura')
        page.click('summary')
        page.fill('#auth input',os.environ['GF_TEST_TOKEN'])
        page.click('#auth button')
    else:
        print('Sesión web disponible')
    page.get_by_text('tester/demo',exact=True).click()
    page.wait_for_timeout(800)
    print(page.inner_text('#results')[:200])
    page.locator('#results a').first.wait_for()
    assert 'test' in page.inner_text('#results')
    print('Panel conectado al repositorio de prueba')
