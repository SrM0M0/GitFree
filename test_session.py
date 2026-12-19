"""Verifica el panel servido por Forgejo con un usuario efímero."""
import os
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:13080'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    context=browser.new_context()
    page=context.new_page()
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
        page.fill('#auth input',os.environ['GF_TEST_TOKEN'])
        page.click('#auth button')
    else:
        print('Sesión web disponible')
    page.get_by_text('tester/demo',exact=True).click()
    page.click('[data-tab="0"]')
    page.wait_for_timeout(800)
    print(page.inner_text('#results')[:200])
    page.locator('#results a').first.wait_for()
    assert 'test' in page.inner_text('#results')
    print('Panel conectado al repositorio de prueba')
    page.locator('[data-tab="5"]').click()
    page.click('#template')
    page.wait_for_timeout(700)
    print('Plantilla',page.input_value('#body')[:45],page.inner_text('#notice'))
    page.on('dialog',lambda dialog: dialog.accept())
    page.fill('#body','Licencia de prueba')
    page.fill('#write',os.environ['GF_WRITE'])
    page.click('#commit')
    page.wait_for_function("document.querySelector('#notice').innerText.includes('Guardado') || document.querySelector('#notice').innerText.includes('rechazó')")
    print(page.inner_text('#notice'))
    assert 'Guardado' in page.inner_text('#notice')
    image=page.evaluate("""()=>{let c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').fillRect(0,0,64,64);return c.toDataURL().split(',')[1]}""")
    import base64
    page.set_input_files('#image',{'name':'icon.png','mimeType':'image/png','buffer':base64.b64decode(image)})
    page.fill('#write',os.environ['GF_WRITE'])
    with page.expect_response('**/demo/avatar') as result:
        page.click('#avatarSave')
    assert result.value.ok, result.value.status
    page.click('[data-tab="7"]')
    for percent in ['68','71']:
        page.click('#editor summary')
        page.fill('#percent',percent)
        page.fill('#version','0.4.0')
        page.fill('#descriptionText','Juego de prueba · España')
        if percent=='68':
            clip=page.evaluate("""async()=>{
                const c=document.createElement('canvas');c.width=c.height=64;
                const stream=c.captureStream(12);
                const recorder=new MediaRecorder(stream,{mimeType:'video/webm'});
                const result=new Promise(ok=>recorder.ondataavailable=async e=>ok(Array.from(new Uint8Array(await e.data.arrayBuffer()))));
                recorder.start();
                for(let i=0;i<8;i++){
                  c.getContext('2d').fillRect(i*6,0,6,64);
                  await new Promise(ok=>setTimeout(ok,110));
                }
                recorder.stop();return result;
            }""")
            page.set_input_files('#uploads',[
                {'name':'foto.png','mimeType':'image/png','buffer':base64.b64decode(image)},
                {'name':'clip.webm','mimeType':'video/webm','buffer':bytes(clip)}])
        page.fill('#cardToken',os.environ['GF_WRITE'])
        with page.expect_response('**/demo/contents') as answer:
            page.click('#cardForm button')
        print('Ficha',answer.value.status)
        if not answer.value.ok:
            print(answer.value.text()[:300])
        assert answer.value.ok
        page.wait_for_function("document.querySelector('.summary strong')?.textContent==='"+percent+"%'")
        page.wait_for_function("document.querySelector('#gallery img')?.naturalWidth===64")
        page.wait_for_function("document.querySelector('#gallery video')?.videoWidth===64")
        assert 'España' in page.inner_text('#description')
    page.click('[data-tab="6"]')
    page.wait_for_timeout(700)
    print(page.inner_text('#results')[:600])
    page.wait_for_function("document.querySelector('#source')?.options.length===3")
    page.select_option('#source',label='mapa/demo')
    page.wait_for_function("document.querySelector('#from')?.innerText.includes('tarea-mapa')")
    page.select_option('#from',label='tarea-mapa')
    assert 'Cambios del mapa' in page.inner_text('#reviewPR')
    page.select_option('#source',label='interfaz/demo')
    page.wait_for_function("document.querySelector('#from')?.innerText.includes('tarea-interfaz')")
    page.select_option('#from',label='tarea-interfaz')
    compare=page.get_attribute('#comparePR','href')
    check=context.new_page()
    response=check.goto(base+compare)
    print('Comparar',response.status,check.url)
    assert response.ok and 'interfaz.txt' in check.inner_text('body')
    page.click('#newBranch summary')
    page.fill('[name="branch"]','agentes/pruebas')
    page.fill('[name="secret"]',os.environ['GF_WRITE'])
    page.click('#forkForm button')
    page.wait_for_timeout(500)
    print(page.inner_text("#newBranch"))
    page.wait_for_function("document.querySelector('#newBranch p').innerText.includes('Rama creada')")
    assert page.locator('#from option:checked').inner_text()=='agentes/pruebas'
    print('Dos forks privados, PR abierta y rama de agente verificados')
