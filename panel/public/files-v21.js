import {showUnzip} from './unzip.js';
import {showNodeBuild} from './node-build.js';
import {Uppy,Tus,sha256,EditorView,EditorState,basicSetup,javascript,html} from './vendor/browser.mjs';
const CHUNK=8*1024*1024,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const queues=new Map();
const hashBlob=async blob=>{const h=sha256.create();for(let p=0;p<blob.size;p+=CHUNK){h.update(new Uint8Array(await blob.slice(p,p+CHUNK).arrayBuffer()));await new Promise(r=>setTimeout(r,0));}return Array.from(h.digest(),n=>n.toString(16).padStart(2,'0')).join('');};
export async function renderFiles({container,sites,slug,dir,request,getCsrf,onLocation,notify,isCurrent=()=>true}){
 const site=sites.find(s=>s.slug===slug),api='/api/files/'+slug,query=p=>new URLSearchParams({path:p});
 const nestedNode=site.type==='node'&&site.entry?.includes('/');
 const data=await request(api+'/list?'+query(dir)),join=n=>[dir,n].filter(Boolean).join('/');if(!isCurrent())return;
 let editor,saved,revision=0;
 const dirty=()=>Boolean(editor&&!editor.state.doc.eq(saved));
 const indicate=()=>editor?.dom.closest('#v21Editor')?.classList.toggle('unsaved',dirty());
 const watch=EditorView.updateListener.of(update=>{if(update.docChanged)indicate();});
 function dispose(){
  revision++;
  editor?.destroy();editor=null;saved=null;
  container.querySelector('#v21Editor')?.classList.remove('unsaved','expanded');
 }
 container.hasDraft=dirty;
 container.disposeEditor=dispose;
 function editorTools(area){
  const toggle=document.createElement('button');
  toggle.className='tiny';toggle.textContent='Toàn màn hình';
  toggle.onclick=()=>{
   const expanded=area.classList.toggle('expanded');
   toggle.textContent=expanded?'Thu nhỏ':'Toàn màn hình';
   editor.requestMeasure();
  };
  area.append(toggle);
  area.scrollIntoView({block:'center'});
 }
 async function save(route,method){
  const view=editor,doc=view.state.doc;
  await request(route,{method,raw:true,body:doc.toString()});
  if(editor===view){saved=doc;indicate();}
 }
 const button=(text,action,value='')=>`<button class="tiny" data-fm="${action}" data-value="${esc(value)}">${esc(text)}</button>`;
 const crumbs=['<button class="textbtn" data-fm="cd" data-value="">/</button>',...dir.split('/').filter(Boolean).map((p,i,a)=>button(p,'cd',a.slice(0,i+1).join('/')))];
 container.innerHTML=`<div class="sectionhead"><h2>Files · ${esc(slug)}</h2><select id="v21Site">${sites.map(s=>`<option ${s.slug===slug?'selected':''}>${esc(s.slug)}</option>`).join('')}</select></div><div class="btnrow">${crumbs.join(' / ')}</div><details id="uploadPanel"><summary>＋ Tải lên</summary><p class="help">Upload chỉ lưu file, không tự giải nén/deploy. Tối đa 512 MiB/file, mỗi phần 8 MiB. Sau khi làm mới, chọn lại đúng file để tiếp tục.</p><div class="card" id="dropZone" tabindex="0"><b>Kéo file vào đây hoặc chọn</b><input id="v21Upload" type="file" multiple><label>Chọn thư mục (nếu trình duyệt hỗ trợ)<input id="v21Folder" type="file" webkitdirectory multiple></label></div></details><div id="uploadQueue"></div><div class="btnrow" style="margin:12px 0">${button('Thư mục mới','mkdir')}${button('File mới','new')}${button('Thùng rác','trash')}</div><details class="fileTools"><summary>Thao tác khác</summary><div class="btnrow">${button('Chuyển mục đã chọn vào rác','delete-selected')}${button('Khôi phục unzip gián đoạn','recover-unzip')}${site.type==='node'?(site.frontend?button('Rollback frontend','rollback-front'):'')+(nestedNode?button('Bản cập nhật / Rollback Node.js','node-build-status'):''):''}</div></details><div class="fileSearch"><input aria-label="Lọc file" id="fileFilter" placeholder="Lọc tên trong thư mục"><button id="siteSearch" class="tiny">Tìm toàn website</button><select id="fileSort" aria-label="Sắp xếp file"><option value="default">Sắp xếp</option><option value="name">Tên A–Z</option><option value="size">Lớn nhất</option><option value="mtime">Mới nhất</option></select></div><div id="searchResults"></div><div class="tablewrap fileList"><table><thead><tr><th></th><th>Tên</th><th>Dung lượng</th><th>Sửa đổi</th><th>Thao tác</th></tr></thead><tbody>${data.files.map(f=>`<tr data-name="${esc(f.name.toLowerCase())}"><td><input aria-label="Chọn ${esc(f.name)}" type="checkbox" data-select="${esc(join(f.name))}"></td><td>${button((f.dir?'📁 ':'')+f.name,f.dir?'cd':'edit',join(f.name))}</td><td>${f.dir?'—':(f.size/1024).toFixed(1)+'KiB'}</td><td>${esc(new Date(f.mtime).toLocaleString('vi-VN'))}</td><td><details><summary aria-label="Thao tác ${esc(f.name)}">•••</summary><div class="btnrow"><a class="tiny" href="${api}/download?${query(join(f.name))}${f.dir?'&zip=1':''}">Tải${f.dir?' ZIP':''}</a>${button('Tên/di chuyển','move',join(f.name))}${button('Copy','copy',join(f.name))}${button('Rác','delete',join(f.name))}</div></details><div class="btnrow">${/\.zip$/i.test(f.name)?button('Giải nén','unzip',join(f.name))+(site.type==='node'&&(!nestedNode||site.frontend)?button('Cập nhật Frontend','frontend',join(f.name)):'')+(nestedNode?button('Cập nhật Node.js / '+site.entry.split('/')[0],'node-build',join(f.name)):button('Deploy toàn app','full-deploy',join(f.name))):''}</div></td></tr>`).join('')}</tbody></table></div><div id="v21Editor" class="card" style="margin-top:14px"></div>`;
 container.querySelector('#dropZone').insertAdjacentHTML('beforeend',button('Kiểm tra upload gián đoạn','recover-upload'));
 if(!matchMedia('(max-width:700px)').matches)container.querySelector('#uploadPanel').open=true;
 if(site.type==='node')container.querySelector('#uploadPanel').insertAdjacentHTML('beforebegin',`<div class="btnrow">${button('Sửa .env','edit-env')}${button('Restart Node.js','restart-node')}</div>`);
 const post=(route,body)=>request(route,{method:'POST',body});
 const refresh=()=>onLocation(slug,dir);
 const key=slug+':'+dir;let uppy=queues.get(key);
 if(!uppy){uppy=new Uppy({autoProceed:false,restrictions:{maxFileSize:512*1024*1024,maxNumberOfFiles:100}});queues.set(key,uppy);
  uppy.addPreProcessor(async ids=>{for(const id of ids){const f=uppy.getFile(id);if(!f)continue;uppy.emit('preprocess-progress',f,{mode:'indeterminate',message:'Kiểm SHA256 theo phần...'});const digest=await hashBlob(f.data);uppy.setFileMeta(id,{sha256:digest});uppy.emit('preprocess-complete',f);}});
  uppy.use(Tus,{endpoint:'/api/uploads/'+slug,chunkSize:CHUNK,limit:1,retryDelays:[0,1000,3000,8000],withCredentials:true,removeFingerprintOnSuccess:true,allowedMetaFields:['path','sha256','confirm'],onBeforeRequest:async(req,file)=>{
   req.setHeader('x-csrf-token',getCsrf());req.setHeader('x-requested-with','XMLHttpRequest');
   if(req.getMethod()==='PATCH'){const offset=Number(req.getHeader('Upload-Offset'));const bytes=await file.data.slice(offset,offset+CHUNK).arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes);req.setHeader('Upload-Checksum','sha256 '+btoa(String.fromCharCode(...new Uint8Array(hash))));req.setHeader('x-mhs-chunk-index',String(Math.floor(offset/CHUNK)));}
  }});
  uppy.on('complete',result=>{if(result.failed.length)notify('Có file lỗi; có thể thử lại.',true);else notify('Đã lưu file. Chọn Làm mới để xem, ZIP chưa được giải nén.');});
 }
 function paint(){const target=document.querySelector('#uploadQueue');if(!isCurrent()||!target||!container.contains(target))return;target.innerHTML=uppy.getFiles().map(f=>`<div><span>${esc(f.meta.path)} <progress aria-label="Tiến độ tải lên" max="100" value="${f.progress.percentage||0}"></progress> ${f.progress.percentage||0}% ${f.error?'· '+esc(f.error):f.progress.uploadComplete?'· Đã lưu':''}</span> ${button(f.isPaused?'Tiếp tục':'Tạm dừng','pause',f.id)} ${button('Thử lại','retry',f.id)} ${button('Hủy','cancel',f.id)}</div>`).join('');}
 for(const event of ['progress','upload-progress','upload-error','upload-success']){if(uppy.mhsPaint)uppy.off(event,uppy.mhsPaint);uppy.on(event,paint);}uppy.mhsPaint=paint;paint();
 async function add(files){for(const file of files){const relative=file.webkitRelativePath||file.name,dest=join(relative),exists=data.files.some(f=>join(f.name)===dest),confirmed=exists&&confirm('Thay file '+dest+'? Bản trước được giữ trong journal upload.');if(exists&&!confirmed)continue;try{uppy.addFile({name:file.name,type:file.type,data:file,meta:{path:dest,relativePath:dest,confirm:confirmed?dest:''}});}catch(e){notify(e.message,true);}}paint();await uppy.upload();}
 container.querySelector('#v21Site').onchange=async e=>{const select=e.target;if(await onLocation(select.value,'')===false)select.value=slug;};
 for(const id of ['v21Upload','v21Folder'])container.querySelector('#'+id).onchange=e=>add(e.target.files).catch(e=>notify(e.message,true));
 const drop=container.querySelector('#dropZone');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();add(e.dataTransfer.files).catch(e=>notify(e.message,true));};
 const tbody=container.querySelector('.fileList tbody');
 const rows=Array.from(tbody.rows,(row,i)=>({row,file:data.files[i]}));
 container.querySelector('#fileSort').onchange=e=>{
  const key=e.target.value,ordered=[...rows];
  if(key==='name')ordered.sort((a,b)=>a.file.name.localeCompare(b.file.name,'vi',{numeric:true}));
  if(key==='size')ordered.sort((a,b)=>b.file.size-a.file.size);
  if(key==='mtime')ordered.sort((a,b)=>b.file.mtime.localeCompare(a.file.mtime));
  tbody.replaceChildren(...ordered.map(item=>item.row));
 };
 container.querySelector('#fileFilter').oninput=e=>{for(const row of container.querySelectorAll('tr[data-name]'))row.hidden=!row.dataset.name.includes(e.target.value.toLowerCase());};
 container.querySelector('.fileList').onchange=()=>{
  if(container.querySelector('[data-select]:checked'))container.querySelector('.fileTools').open=true;
 };
 container.querySelector('#siteSearch').onclick=async()=>{try{const q=container.querySelector('#fileFilter').value,result=await request(api+'/search?'+new URLSearchParams({q}));container.querySelector('#searchResults').innerHTML=result.results.map(f=>button(f.path,f.dir?'cd':'edit',f.path)).join(' ');}catch(e){notify(e.message,true);}};
 container.onclick=async e=>{const b=e.target.closest('[data-fm]');if(!b)return;e.stopPropagation();const action=b.dataset.fm,value=b.dataset.value;b.disabled=true;
  if(!isCurrent())return;
  if(['edit','edit-env','trash','unzip','recover-unzip','node-build','node-build-status'].includes(action)){
   if(dirty()&&!confirm('Bỏ thay đổi chưa lưu để tiếp tục?')){b.disabled=false;return;}
   dispose();
   container.querySelector('#v21Editor').replaceChildren();
  }
  const currentRevision=revision;
  const active=()=>isCurrent()&&currentRevision===revision;
  delete container.querySelector('#v21Editor').dataset.unzipId;
  if(!['node-build','node-build-status'].includes(action)){const area=container.querySelector('#v21Editor');area.onclick=null;area.onsubmit=null;area.oninput=null;delete area.dataset.unzipId;}
  try{
   if(action==='cd')return onLocation(slug,value);
   if(action==='node-build'||action==='node-build-status'){return showNodeBuild({area:container.querySelector('#v21Editor'),slug,archive:action==='node-build'?value:null,request,notify});}
   if(action==='edit-env'){const {text}=await request('/api/sites/'+slug+'/node-env-editor'),area=container.querySelector('#v21Editor');if(!active())return;area.innerHTML=`<h3>.env</h3><p class="help">Cấu hình riêng của website. Lưu rồi Restart Node.js để áp dụng. Bản trước được backup riêng.</p><div id="codeEditor"></div>${button('Lưu .env','save-env')}`;editor=new EditorView({state:EditorState.create({doc:text,extensions:[watch,basicSetup,EditorView.lineWrapping]}),parent:area.querySelector('#codeEditor')});saved=editor.state.doc;editorTools(area);return;}
   if(action==='save-env'){await save('/api/sites/'+slug+'/node-env-editor?confirm='+encodeURIComponent(slug),'POST');notify('Đã lưu .env. Restart Node.js để áp dụng.');return;}
   if(action==='restart-node'){const r=await post('/api/sites/'+slug+'/node-start',{confirm:slug});notify(r.started?'Node.js đã chạy, HTTP '+r.health.status:r.error,!r.started);return;}
   if(action==='pause'){uppy.pauseResume(value);paint();return;}if(action==='retry'){await uppy.retryUpload(value);paint();return;}if(action==='cancel'){uppy.removeFile(value);paint();return;}
   if(action==='mkdir'||action==='new'){const name=prompt(action==='mkdir'?'Tên thư mục mới':'Tên file mới');if(!name)return;if(action==='mkdir')await post(api+'/mkdir',{path:join(name)});else await request(api+'/write?'+query(join(name)),{method:'PUT',body:'',raw:true});return refresh();}
   if(action==='delete'||action==='delete-selected'){const selected=action==='delete'?[value]:Array.from(container.querySelectorAll('[data-select]:checked'),n=>n.dataset.select);if(!selected.length||!confirm('Chuyển '+selected.length+' mục vào thùng rác?'))return;for(const p of selected)await post(api+'/delete',{path:p,confirm:p});return refresh();}
   if(action==='move'||action==='copy'){const dest=prompt('Đường dẫn đích tính từ root site',value);if(!dest||dest===value)return;await post(api+'/move',{source:value,dest,copy:action==='copy',confirm:slug});return refresh();}
   if(action==='trash'){const r=await request(api+'/trash');if(!active())return;container.querySelector('#v21Editor').innerHTML='<h3>Thùng rác (chỉ site này)</h3>'+r.items.map(i=>`<p>${esc(i.original)} ${button('Khôi phục','restore-trash',i.id)}</p>`).join('');return;}
   if(action==='restore-trash'){await post(api+'/trash-restore',{id:value,confirm:slug});return refresh();}
   if(action==='recover-upload'){const r=await request(api+'/upload-journals');if(!r.items.length){notify('Không có upload cần recovery.');return;}const id=prompt(r.items.map(i=>i.id+' · '+i.path+' · '+i.phase).join('\n')+'\nNhập ID cần xác minh/khôi phục:');if(!id)return;if(prompt('Nhập '+slug+' để xác nhận recovery')===slug)await post(api+'/upload-recover',{id,confirm:slug});return refresh();}
   if(action==='recover-unzip'||action==='unzip'){return showUnzip({area:container.querySelector('#v21Editor'),slug,archive:action==='unzip'?value:null,dir,request,refresh});}
   if(action==='frontend'){if(!site.frontend){const target=prompt('Thư mục frontend riêng (không được chứa backend/data)','dist');if(!target)return;await request('/api/sites/'+slug+'/frontend',{method:'PUT',body:{target,confirm:slug}});site.frontend=target;}const plan=await post('/api/sites/'+slug+'/frontend-preview',{archive:value});if(!confirm('Thay riêng /'+plan.target+' bằng '+plan.files+' mục, '+plan.bytes+' bytes? Backend '+plan.backendEntry+' và SQL giữ nguyên.'))return;const restart=confirm('Restart Node sau cập nhật? Cancel = không restart (mặc định).');await post('/api/sites/'+slug+'/frontend-deploy',{archive:value,sha256:plan.sha256,confirm:slug,restart});return refresh();}
   if(action==='rollback-front'){if(prompt('Nhập '+slug+' để rollback riêng frontend')===slug)await post('/api/sites/'+slug+'/frontend-rollback',{confirm:slug});return refresh();}
   if(action==='full-deploy'){if(prompt('Deploy toàn ứng dụng có thể thay backend. Database migration không rollback được bằng code. Nhập '+slug+' để tiếp tục')!==slug)return;const plan=await post(api+'/unzip-preview',{archive:value,dest:'.full-deploy-preview',mode:'cancel'});await post('/api/sites/'+slug+'/deploy-stored',{archive:value,sha256:plan.sha256,confirm:slug});return refresh();}
   if(action==='edit'){
    const area=container.querySelector('#v21Editor');
    if(/\.(png|jpe?g|gif|webp)$/i.test(value)){const item=data.files.find(f=>join(f.name)===value);if(!item||item.size>10*1024*1024)throw Error('Preview ảnh tối đa10MiB');const r=await fetch(api+'/download?'+query(value),{credentials:'same-origin'});if(!r.ok)throw Error('Preview không được phép');const blob=await r.blob();if(!active())return;const url=URL.createObjectURL(blob);area.innerHTML=`<img alt="Preview" style="max-width:100%" src="${url}">`;area.querySelector('img').onload=()=>URL.revokeObjectURL(url);return;}
    const {text}=await request(api+'/read?'+query(value));if(!active())return;area.innerHTML=`<h3>${esc(value)}</h3><div id="codeEditor"></div>${button('Lưu','save',value)}`;editor=new EditorView({state:EditorState.create({doc:text,extensions:[watch,basicSetup,/\.(html|php)$/i.test(value)?html():javascript(),EditorView.lineWrapping]}),parent:area.querySelector('#codeEditor')});saved=editor.state.doc;editorTools(area);return;
   }
   if(action==='save'){await save(api+'/write?'+query(value),'PUT');notify('Đã lưu');}
  }catch(err){notify(err.message,true);}finally{b.disabled=false;}
 };
}
