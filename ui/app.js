'use strict';
const $=id=>document.getElementById(id);
const paths={
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 repo:'M5 19V5q0-2 2-2h12v18H7a2 2 0 0 1 0-4h12M9 7h6',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 issue:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 8v5m0 3v.1',
 pr:'M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6v13m12-5a3 3 0 1 0 0 6 3 3 0 0 0 0-6V9q0-4-4-4h-3m3-3-3 3 3 3',
 disk:'M3 14l3-10h12l3 10v6H3zM3 14h18M7 17h1',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11z',
 bell:'M4 17h16l-2-4V9a6 6 0 1 0-12 0v4zM10 21h4',
 refresh:'M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-15-3m-1 5a8 8 0 0 0 15 3',
 plus:'M4 12h16M12 4v16',arrow:'M6 18 18 6H7m11 0v11',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',
 team:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a7 7 0 0 1 14 0M16 4q7 4 0 8m1 3q5 1 5 6',
 down:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
 code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18'
};
const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const palette=['var(--accent)','var(--blue)','var(--violet)','var(--gold)','#ef849f','#87bf71'];
const date=s=>new Date(s).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'});
const size=k=>k>=1048576?(k/1048576).toFixed(1)+' GiB':k>=1024?(k/1024).toFixed(1)+' MiB':k+' KiB';
const base=r=>'/'+r.full_name.split('/').map(encodeURIComponent).join('/');
let token='',repos=[],view=0,page=0,pins=new Set(),key='',visible=[],detailSeq=0,seq=0;
const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
function save(k,v){try{localStorage.setItem(k,v)}catch{}}
document.documentElement.classList.toggle('light',read('gf-theme')==='light');
$('theme').onclick=()=>save('gf-theme',document.documentElement.classList.toggle('light')?'light':'dark');
for(const [id,k] of Object.entries({theme:'moon',lens:'search',refresh:'refresh',bell:'bell'}))$(id).innerHTML=icon(k);
const views=['Vista general','Repositorios','Favoritos'];
function links(rows,arrow=false){return rows.map(([i,t,u])=>'<a href="'+esc(u)+'">'+icon(i)+t+(arrow?icon('arrow'):'')+'</a>').join('')}
$('nav').innerHTML='<label>ESPACIO DE TRABAJO</label>'+views.map((v,i)=>'<button data-view="'+i+'">'+icon(['home','repo','star'][i])+v+'</button>').join('')+
 links([['issue','Incidencias','/issues'],['pr','Pull requests','/pulls'],['bell','Notificaciones','/notifications']])+
 '<label>GESTIÓN</label>'+links([['search','Explorar','/explore/repos'],['team','Organizaciones','/user/settings/organization'],['lock','Claves SSH','/user/settings/keys'],['home','Forgejo','/']]);
$('quick').innerHTML=links([['plus','Crear repositorio','/repo/create'],['down','Importar proyecto','/repo/migrate'],['team','Crear organización','/org/create'],['code','Tokens de API','/user/settings/applications'],['lock','Seguridad y 2FA','/user/settings/security']],true);
$('nav').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 view=+b.dataset.view;$('filter').value='';$('q').value='';render();
};
async function api(path){
 const res=await fetch('/api/v1'+path,{cache:'no-store',credentials:token?'omit':'same-origin',headers:token?{Authorization:'token '+token}:{},signal:AbortSignal.timeout(20000)});
 if(res.status===409&&path.includes('/commits?'))return [];
 if(!res.ok)throw Error(String(res.status));
 if(!res.headers.get('content-type')?.includes('json'))throw Error('401');
 return res.json();
}
async function load(){
 const run=++seq;
 $('dash').hidden=$('login').hidden=true;$('status').textContent='Consultando tus repositorios…';
 $('detail').close();$('user').textContent='Mi cuenta';$('avatar').textContent='G';
 try{
  const user=await api('/user'),all=new Map();
  for(let n=1;;n++){
   const batch=await api('/user/repos?limit=50&page='+n);
   if(run!==seq)return;
   if(!batch.length)break;
   const before=all.size;
   batch.forEach(r=>all.set(r.id,r));
   if(all.size===before)throw Error('paginación');
  }
  if(run!==seq)return;
  repos=[...all.values()];key='gf-pins-'+user.id;pins=new Set(JSON.parse(read(key)||'[]'));
  $('avatar').textContent=user.login[0].toUpperCase();$('user').textContent=user.login;
  $('sync').textContent=user.login+' · Actualizado a las '+new Date().toLocaleTimeString('es-ES');
  $('status').textContent='';$('dash').hidden=false;render();
 }catch(e){
  console.warn("GitFree",e.message);
  if(run!==seq)return;
  token='';$('status').textContent='';$('login').hidden=false;
  $('reason').textContent=['401','403'].includes(e.message)?'El panel necesita un token de lectura. Inicia sesión en Forgejo para generar uno en Aplicaciones.':'No se pudo consultar Forgejo. Comprueba la conexión y pulsa actualizar.';
 }
}
$('refresh').onclick=load;
$('auth').onsubmit=e=>{e.preventDefault();token=e.target.elements[0].value.trim();e.target.reset();load()};
function render(reset=true){
 if(reset)page=0;
 document.querySelectorAll('[data-view]').forEach((b,i)=>b.classList.toggle('on',i===view));
 $('title').textContent=views[view];
 const query=$('q').value.trim().toLowerCase(),f=$('filter').selectedIndex;
 visible=repos.filter(r=>(view!==2||pins.has(r.id))&&[true,r.private,!r.private,r.archived,!r.archived,r.fork][f]&&
 [r.full_name,r.language,r.description].join(' ').toLowerCase().includes(query));
 const sort=$('sort').selectedIndex;
 visible.sort((a,b)=>[Date.parse(b.updated_at)-Date.parse(a.updated_at),a.full_name.localeCompare(b.full_name),b.stars_count-a.stars_count,b.size-a.size][sort]);
 const total=visible.length,sum=k=>visible.reduce((a,r)=>a+(r[k]||0),0);
 $('stats').hidden=view!==0;
 $('stats').innerHTML=[['repo','Repositorios',total],['issue','Incidencias',sum('open_issues_count')],['pr','PR abiertas',sum('open_pr_counter')],['disk','Tamaño Git',size(sum('size'))]].map(([i,t,v],n)=>'<div class="stat" style="--t:'+palette[n]+'"><i>'+icon(i)+'</i><p>'+t+'</p><b>'+v+'</b></div>').join('');
 $('count').textContent=total;
 const counts=new Map();
 for(const r of visible){const l=r.language||'Sin clasificar';counts.set(l,(counts.get(l)||0)+1)}
 const langs=[...counts].sort((a,b)=>b[1]-a[1]);
 if(langs.length>6)langs.push(['Otros',langs.splice(5).reduce((a,p)=>a+p[1],0)]);
 let end=0;
 const gradient=langs.map(([,n],i)=>{const a=end;end+=100*n/total;return palette[i]+' '+a+'% '+end+'%'}).join(',');
 $('langs').innerHTML=total?'<div class="ring" style="background:conic-gradient('+gradient+')"><div><b>'+total+'</b><p>repositorios</p></div></div>'+langs.map(([l,n],i)=>'<div class="legend"><i class="dot" style="--t:'+palette[i]+'"></i><span class="clip">'+esc(l)+'</span><b>'+n+'</b></div>').join(''):'<p>Sin datos para esta selección.</p>';
 const per=view===0?6:15;
 page=Math.min(page,Math.max(0,Math.ceil(total/per)-1));
 $('list').innerHTML=visible.slice(page*per,(page+1)*per).map(r=>{
  const color=palette[Math.abs(r.id)%palette.length],p=pins.has(r.id);
  return '<div class="repo">'+tile(r,color)+'<div class="info"><button data-id="'+r.id+'"><span class="clip">'+esc(r.full_name)+'</span>'+(r.private?icon('lock'):'')+'</button><p>'+esc(r.description||'')+'</p><div class="meta"><span><i class="dot" style="--t:'+palette[Math.max(0,langs.findIndex(([l])=>l===(r.language||'Sin clasificar')))%6]+'"></i>'+esc(r.language||'Sin clasificar')+'</span><span>'+icon('star')+r.stars_count+'</span><span>'+size(r.size)+'</span><time>'+date(r.updated_at)+'</time>'+(r.archived?'Archivado':'')+'</div></div><button aria-label="Favorito local" aria-pressed="'+p+'" class="pin '+(p?'on':'')+'" data-pin="'+r.id+'">'+icon('star')+'</button><a aria-label="Abrir en Forgejo" href="'+esc(base(r))+'">'+icon('arrow')+'</a></div>';
 }).join('')||'<div class="repo"><p>'+(repos.length?'Sin coincidencias. Prueba otro filtro o marca un favorito.':'Crea o importa tu primer repositorio para empezar.')+'</p></div>';
 $('pager').innerHTML=total>per?'<button data-step="-1" '+(page?'':'disabled')+'>Anterior</button> '+(page+1)+' / '+Math.ceil(total/per)+' <button data-step="1" '+((page+1)*per>=total?'disabled':'')+'>Siguiente</button>':'';
}
$('pager').onclick=e=>{if(e.target.dataset.step){page+=+e.target.dataset.step;render(false);$('list').scrollIntoView()}};
$('list').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.pin){const id=+b.dataset.pin;if(pins.has(id))pins.delete(id);else pins.add(id);save(key,JSON.stringify([...pins]));render(false)}
 else detail(repos.find(r=>r.id===+b.dataset.id));
};
$('q').oninput=$('filter').onchange=$('sort').onchange=()=>render();
document.addEventListener('keydown',e=>{if(e.key==='/'&&!$('detail').open&&e.target.tagName!=='INPUT'){e.preventDefault();$('q').focus()}});
$('export').onclick=()=>{
 const lines=[['Repositorio','Privado','Lenguaje','Rama','KiB','Estrellas','Incidencias','PR','Actualización'],...visible.map(r=>[r.full_name,r.private,r.language,r.default_branch,r.size,r.stars_count,r.open_issues_count,r.open_pr_counter,r.updated_at])];
 const csv=lines.map(row=>row.map(v=>'"'+String(v??'').replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"').join(';')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='gitfree.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('close').onclick=()=>$('detail').close();
$("detail").onclose=()=>{detailSeq++; $("results").replaceChildren()};
function detail(r){
 const root=base(r),ref=encodeURIComponent(r.default_branch);
 $('name').textContent=r.full_name;
 const items=[['Código',''],['Nueva incidencia','/issues/new'],['Comparar','/compare'],['Wiki','/wiki'],['Versiones','/releases'],['ZIP','/archive/'+ref+'.zip']];
 if(r.permissions?.admin)items.push(['Ajustes','/settings']);
 $('links').innerHTML=items.map(([t,p])=>'<a href="'+esc(root+p)+'">'+t+'</a>').join('')+'<button data-copy="clone_url">Copiar HTTP</button><button data-copy="ssh_url">Copiar SSH</button><input hidden readonly aria-label="URL de clonación">';
 $('links').onclick=async e=>{
  const k=e.target.dataset.copy;if(!k)return;
  try{await navigator.clipboard.writeText(r[k]);e.target.textContent='Copiado ✓'}
  catch{const input=$('links').querySelector('input');input.hidden=false;input.value=r[k];input.select()}
 };
 const tabs=[['Commits','commits?limit=15'],['Ramas','branches?limit=15'],['Incidencias','issues?type=issues&state=open&limit=15'],['PR','pulls?state=open&limit=15'],['Versiones','releases?limit=15'],['Proyecto','profile']];
 $('tabs').innerHTML=tabs.map(([t],i)=>'<button data-tab="'+i+'">'+t+'</button>').join('');
 async function show(i){
  const run=++detailSeq;
  [...$('tabs').children].forEach((el,j)=>el.classList.toggle('on',i===j));
  $('results').textContent='Consultando…';
  try{
   if(i===5){await profile(r,root,run);return}
   const data=await api('/repos'+root+'/'+tabs[i][1]);
   if(run!==detailSeq)return;
   $('results').innerHTML=data.map(v=>{
    const url=['/commit/'+v.sha,'/src/branch/'+encodeURIComponent(v.name),'/issues/'+v.number,'/pulls/'+v.number,'/releases/tag/'+encodeURIComponent(v.tag_name)][i];
    const title=[v.commit?.message?.split('\n')[0],v.name,'#'+v.number+' '+v.title,'#'+v.number+' '+v.title,v.name||v.tag_name][i];
    const when=v.created||v.created_at||v.commit?.author?.date;
    return '<a href="'+esc(root+url)+'">'+esc(title)+'<p>'+esc(v.user?.login||v.commit?.author?.name||v.commit?.id?.slice(0,8))+(when?' · '+date(when):'')+'</p></a>';
   }).join('')||'<p>Sin resultados.</p>';
   if(data.length===15)$('results').innerHTML+='<a href="'+esc(root+['/commits/branch/'+ref,'/branches','/issues','/pulls','/releases'][i])+'">Ver todo en Forgejo →</a>';
  }catch{if(run===detailSeq)$('results').textContent='Sección no disponible. Revisa los permisos o abre el proyecto en Forgejo.'}
 }
 $('tabs').onclick=e=>{if(e.target.dataset.tab)show(+e.target.dataset.tab)};
 $('detail').showModal();show(0);
}
load();

function tile(r,color){
 let content=esc(r.name.slice(0,2).toUpperCase());
 if(r.avatar_url){
  try{
   const url=new URL(r.avatar_url,location.origin);
   if(url.origin===location.origin)content='<img alt="" src="'+esc(url.href)+'">';
  }catch{}
 }
 return '<div class="tile" style="--t:'+color+'">'+content+'</div>';
}
async function profile(r,root,run){
 const prefix='/repos'+root;
 const [files,langs]=await Promise.all([api(prefix+'/contents').catch(()=>null),api(prefix+'/languages').catch(()=>null)]);
 if(run!==detailSeq)return;
 const names=(files||[]).map(f=>f.name);
 const license=names.find(n=>/^(licen[cs]e|copying)(\..*)?$/i.test(n));
 const recipes=[['Unity','unity','ProjectSettings'],['Android','android','gradlew'],['Node','node','package.json'],['Rust','rust','Cargo.toml'],['Go','go','go.mod'],['Godot','godot','project.godot'],['Python','python','pyproject.toml'],['.NET','dotnet',names.find(n=>n.endsWith('.csproj'))]].filter(a=>names.includes(a[2]));
 const bytes=Object.values(langs||{}).reduce((a,b)=>a+b,0);
 const rows=Object.entries(langs||{}).sort((a,b)=>b[1]-a[1]).map(([lang,num])=>'<div class="legend">'+esc(lang)+'<b>'+(num*100/bytes).toFixed(1)+' %</b></div>').join('');
 const dest=esc(root+'/src/branch/'+encodeURIComponent(r.default_branch)+'/');
 $('results').innerHTML='<h3>Lenguajes por bytes</h3>'+(rows||'<p>Sin estadísticas disponibles.</p>')+
 '<h3>Compilar en tu equipo</h3><p>Desde GitFree, indica la ruta de una copia local revisada. Requiere Python 3.11+ y el SDK correspondiente. Ejecuta solo en una máquina de compilación de confianza.</p>'+
 (recipes.map(([t,k])=>'<strong>'+t+'</strong><code>python build.py "../PROYECTO" --type '+k+' --trusted'+(['unity','godot'].includes(k)?' --target windows':'')+'</code>').join('')||'<p>Sin receta en la raíz. Para subcarpetas usa el analizador local.</p><code>python build.py "../PROYECTO"</code>')+
 '<h3>Licencia</h3>'+(license?'<a href="'+dest+esc(encodeURIComponent(license))+'">'+esc(license)+'</a>':files?'<p>Sin archivo de licencia reconocido en la raíz.</p>':'<p>No se pudo consultar la raíz.</p>')+
 '<select id="license" aria-label="Plantilla"><option>MIT</option><option>Apache-2.0</option><option>GPL-3.0-only</option><option>BSD-3-Clause</option><option>Personalizada</option></select> <button id="template">Cargar texto</button><textarea id="body" aria-label="Texto de licencia" placeholder="Revisa el texto, el año y el titular antes de guardar."></textarea>'+
 '<p>La licencia se añade como archivo LICENSE en la rama predeterminada. No sustituye una licencia existente.</p>'+
 '<h3>Icono del repositorio</h3><input type="file" id="image" accept="image/png,image/jpeg"><p>PNG o JPEG cuadrado de hasta 1 MiB. Se sustituirá el icono actual.</p>'+
 '<h3>Guardar en Forgejo</h3><p>Introduce un token temporal con write:repository de la misma cuenta solo para la acción elegida. Revócalo después en Aplicaciones.</p><input id="write" type="password" autocomplete="off" placeholder="Token para esta acción" aria-label="Token de escritura"><br>'+
 (files&&!license?'<button id="commit">Añadir LICENSE</button> ':'')+(r.permissions?.admin?'<button id="avatarSave">Actualizar icono</button>':'')+'<p id="notice" role="status"></p>';
 const notice=$('notice'),body=$('body');
 $('template').onclick=async()=>{
  const id=$('license').value;
  if(id==='Personalizada'){body.focus();return}
  if(body.value&&!confirm('¿Sustituir el borrador?'))return;
  try{
   const template=await api('/licenses/'+encodeURIComponent(id));
   if(!template.body)throw Error();
   body.value=template.body;notice.textContent='Revisa el contenido antes de guardar.';
  }catch{notice.textContent='Plantilla no disponible. Puedes pegar el texto manualmente.'}
 };
 async function write(icon){
  const field=$('write'),once=field.value.trim();field.value='';
  if(!once){notice.textContent='Falta el token de escritura.';return}
  try{
   let payload;
   if(icon){
    const file=$('image').files[0];
    if(!file||file.size>1048576||!['image/png','image/jpeg'].includes(file.type))throw Error('Elige un PNG o JPEG de hasta 1 MiB.');
    const bitmap=await createImageBitmap(file);
    if(bitmap.width!==bitmap.height||bitmap.width>4096)throw Error('El icono debe ser cuadrado y no superar 4096 px.');
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    canvas.getContext('2d').drawImage(bitmap,0,0,256,256);bitmap.close();
    payload={image:canvas.toDataURL('image/png').split(',')[1]};
   }else{
    if(!body.value.trim())throw Error('Falta el texto de la licencia.');
    const content=Array.from(new TextEncoder().encode(body.value),b=>String.fromCharCode(b)).join('');
    payload={content:btoa(content),message:'Añadir LICENSE',branch:r.default_branch};
   }
   if(run!==detailSeq||!confirm((icon?'¿Sustituir el icono de ':'¿Confirmar LICENSE en '+r.default_branch+' de ')+r.full_name+'?'))return;
   const res=await fetch('/api/v1'+prefix+(icon?'/avatar':'/contents/LICENSE'),{method:'POST',credentials:'omit',redirect:'error',headers:{Authorization:'token '+once,'Content-Type':'application/json'},body:JSON.stringify(payload)});
   if(!res.ok)throw Error('Forgejo rechazó el cambio ('+res.status+'). Revisa permisos, rama y archivos existentes.');
   notice.textContent='Guardado. Actualiza el panel para ver los cambios.';
   if(!icon&&run===detailSeq)$('commit').disabled=true;
  }catch(e){notice.textContent=e.message}
 }
 if($('commit'))$('commit').onclick=()=>write(false);
 if($('avatarSave'))$('avatarSave').onclick=()=>write(true);
}
