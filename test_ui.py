from playwright.sync_api import sync_playwright
from pathlib import Path
import json,base64
repos=[dict(id=i,name=n,full_name='Equipo/'+n,language=l,description=d,private=i!=2,updated_at='2026-12-%02dT10:00:00Z'%(19-i),size=s,stars_count=7-i,open_issues_count=i+1,open_pr_counter=i%2,default_branch='main',permissions={'admin':True}) for i,(n,l,d,s) in enumerate([
('Sierra','C#','Supervivencia en la península ibérica · Unity 6',12345678),
('Brisa','Kotlin','Cliente Android para el asistente personal',93468),
('GitFree','JavaScript','Plataforma privada de desarrollo con Docker',1800),
('Estudio','Python','Herramientas de edición de vídeo local',90467),
('Comunidad','JavaScript','Portal de la comunidad y gestión de servidores',24876),
('Delta','C#','Incubación y crianza de criaturas',473870)])]
def route(r):
 u=r.request.url.split("localhost/")[-1]
 if u.startswith('api/'):
  result={'id':1,'login':'Equipo'} if u.endswith('/user') else repos if 'user/repos' in u and 'page=1' in u else []
  if '/forks?' in u and 'page=1' in u:
   result=[dict(id=30+i,full_name=n+'/Sierra',owner={'login':n},default_branch='main') for i,n in enumerate(['Mapa','Interfaz'])]
  if '/branches?' in u and 'page=1' in u:
   result=[{'name':'main','commit':{'id': '0' if '/Equipo/' in u else '1'}}]
  if 'contents/.gitfree.json' in u:
   idx=next(i for i,r in enumerate(repos) if r['name']==u.split('/')[4])
   meta={'version':['0.6.1','1.2.0','0.4.0','0.8.2','2.1.0','0.3.0'][idx],'progress':[68,91,76,45,100,24][idx],'phase':['Alfa','Beta','Desarrollo','Desarrollo','Publicado','Prototipo'][idx],'description':repos[idx]['description'],'media':[]}
   result={'content':base64.b64encode(json.dumps(meta).encode()).decode(),'sha':'test'}
  r.fulfill(body=json.dumps(result),content_type='application/json')
 else:r.fulfill(path='ui/'+u.split('?')[0])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
 for w,h in [(1440,1220),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h})
  errors=[]
  p.on("console",lambda msg:print(msg.text))
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.route('**/*',route)
  p.goto('http://localhost/index.html')
  p.wait_for_timeout(600)
  print(errors,p.locator('body').inner_text()[:700])
  p.wait_for_selector('.repo',timeout=6000)
  p.evaluate("document.getElementById('sync').textContent='Equipo · Datos de demostración'")
  p.screenshot(path=f'GitFree-{w}.png')
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  assert p.evaluate("Array.from(document.querySelectorAll('nav button')).every(el=>el.clientWidth>=el.scrollWidth)")
  p.locator('.pin').first.click()
  p.locator('[data-view="2"]').click()
  assert p.locator('.repo').count()==1
  p.locator('[data-id]').first.click()
  p.locator('[data-tab="6"]').click()
  p.wait_for_selector('#comparePR')
  assert p.locator('#comparePR').get_attribute('href')=='/Equipo/Sierra/compare/main...Mapa:main'
  p.mouse.move(0,0)
  p.wait_for_timeout(200)
  p.screenshot(path=f'GitFree-Agentes-{w}.png')
  assert p.evaluate("document.getElementById('detail').scrollWidth<=document.getElementById('detail').clientWidth")
  p.locator('[data-tab="8"]').click()
  report={'project':'Sierra','utc':'2026-12-19T10:00:00Z','status':'BLOQUEADO','counts':{'BLOQUEO':1,'AVISO':0},'files':27,'issues':[{'level':'BLOQUEO','path':'<img src=x>','line':7,'message':'Conflicto Git pendiente'}]}
  p.set_input_files('#guardFile',{'name':'report.json','mimeType':'application/json','buffer':json.dumps(report).encode()})
  p.wait_for_selector('.guardIssue')
  assert p.locator('#guardIssues img').count()==0
  p.select_option('#guardFilter','AVISO')
  assert p.locator('.guardIssue').count()==0
  p.locator('[data-tab="2"]').click()
  p.keyboard.press('Escape')
  p.locator('[data-view="0"]').click()
  p.fill('#q','Kotlin')
  assert p.locator('[data-id]').count()==1
  p.click('#theme')
  with p.expect_download() as grab:p.click('#export')
  assert 'Brisa' in grab.value.path().read_text()
  assert not errors,errors
  print(w,'OK')
