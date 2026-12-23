import {sqlImportUi} from './sql-import.js';
import {nodeSetupUi} from './node-setup.js';
import {siteWizardUi,domainStateLabel} from './site-wizard.js';
const remoteEntry=document.querySelector('meta[name="mhs-auth-mode"]')?.content==='access-sso';
const state={authMode:remoteEntry?'access-sso':'local-password',user:null,csrf:'',tab:'dashboard',sites:[],selectedSite:'',dir:'',selectedFile:'',stats:null};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtBytes=n=>{if(!Number.isFinite(+n))return '—';if(n<1024)return n+' B';let i=0;while(n>=1024&&i<4){n/=1024;i++;}return n.toFixed(1)+' '+['B','KB','MB','GB','TB'][i]};
const qs=o=>new URLSearchParams(o).toString();
let toastTimer,navigation=0;
function toast(message,error=false){const node=$('#toast');node.textContent=message;node.className='toast'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.add('hide'),4200);}
async function req(route,{method='GET',body,raw=false,headers={}}={}){
 const opts={method,credentials:'same-origin',headers:{'x-requested-with':'XMLHttpRequest',...headers}};
 if(method!=='GET')opts.headers['x-csrf-token']=state.csrf;
 if(body!==undefined){if(raw){opts.body=body;}else{opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}}
 let res;try{res=await fetch(route,opts);}catch{throw Error('Không kết nối được panel');}
 if(!res.ok){let msg='HTTP '+res.status;try{msg=(await res.json()).error||msg;}catch{}if(res.status===401||res.status===403&&remoteEntry&&/Remote Access verification required|Access session logged out|Use Cloudflare Access/.test(msg))showLogin();throw Error(msg);}
 return res.json();
}
function showLogin(){historySamples.length=0;state.user=null;if(remoteEntry){$('#loginForm').classList.add('hide');let message=$('#remoteDenied');if(!message){message=document.createElement('div');message.id='remoteDenied';message.className='login-card';message.textContent='Phiên Cloudflare Access đã hết hiệu lực hoặc chưa được phép. Tải lại trang để xác thực Access; không dùng mật khẩu Admin tại hostname Internet.';$('#login').append(message);}$('#shell').classList.add('hide');$('#login').classList.remove('hide');return;}$('#shell').classList.add('hide');$('#login').classList.remove('hide');}
function showPanel(){$('#login').classList.add('hide');$('#shell').classList.remove('hide');nav(state.tab);}
function modal(title,html){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=html;$('#modal').classList.remove('hide');}
function closeModal(){$('#modal').classList.add('hide');$('#modalBody').innerHTML='';}
function input(name,label,placeholder='',val='',type='text'){return `<div class="inputgroup"><label>${esc(label)}</label><input name="${esc(name)}" placeholder="${esc(placeholder)}" value="${esc(val)}" type="${esc(type)}" required></div>`;}
const sqlUi=sqlImportUi({req,modal,esc,input,toast});
const nodeUi=nodeSetupUi({req,modal,esc,input,toast});
const siteUi=siteWizardUi({req,modal,esc,input,btn,toast,loadSites,onCreated:()=>nav('sites')});
function busy(button,func){if(!button)return func();button.disabled=true;const old=button.textContent;button.textContent='Đang xử lý...';return Promise.resolve().then(func).catch(e=>{toast(e.message,true);throw e;}).finally(()=>{button.disabled=false;button.textContent=old;});}
function page(title,html){$('#pageTitle').textContent=title;$('#content').innerHTML=html;}
function btn(s,a,cls='tiny'){return `<button class="${cls}" data-action="${a}">${esc(s)}</button>`;}
function serviceBadge(out){const running=out?.ok&&String(out.out||'').startsWith('run:');return `<span class="badge ${running?'good':'bad'}">${running?'Running':'Offline'}</span>`;}
const historySamples=[];
function trends(){
 const series=[['CPU','cpu'],['RAM','ram'],['Nhiệt độ pin','heat'],['Mạng nhận','rx']];
 return '<div class="grid trends">'+series.map(([name,key])=>{
  const values=historySamples.map(sample=>sample[key]);
  const peak=['cpu','ram'].includes(key)?100:Math.max(1,...values.filter(Number.isFinite));
  return `<div class="card"><strong>${name}</strong><div class="bars">${values.map((v,i)=>`<i title="${historySamples[i].time} · ${v??'—'}" style="height:${Number.isFinite(v)?Math.max(3,v*100/peak):0}%"></i>`).join('')}</div>
  <small>${values.some(Number.isFinite)?'Đỉnh '+(key==='rx'?fmtBytes(Math.max(...values.filter(Number.isFinite)))+'/s':Math.max(...values.filter(Number.isFinite))+(key==='heat'?' °C':'%')):'Chưa có dữ liệu'}</small></div>`;
 }).join('')+'</div>';
}
async function dashboard(){const generation=navigation;const [s,access]=await Promise.all([req('/api/overview'),req('/api/remote-access')]);if(generation!==navigation||!['dashboard','monitor'].includes(state.tab))return;state.stats=s;const b=s.battery||{};
 const batteryPercent=Number.isFinite(b.percentage)?Math.round(b.percentage)+'%':'—';
 const batteryTemperature=Number.isFinite(b.temperature)?b.temperature.toFixed(1)+'°C':'—';
 const batteryState=b.status==='CHARGING'?'Đang sạc':b.status==='FULL'?'Đã sạc đầy':b.status==='DISCHARGING'?'Đang xả pin':b.status==='NOT_CHARGING'?'Không sạc':b.plugged==='UNPLUGGED'?'Không cắm sạc':b.plugged||'Chưa xác định';
 const batteryHealth=b.health==='GOOD'?'Pin bình thường':b.health||'Chưa xác định';
 const batteryMeta=b.available?esc(batteryState+' · '+batteryHealth):'Termux:API chưa phản hồi';
 const batteryWarn=Number.isFinite(b.percentage)&&b.percentage<20?' · Pin thấp':'';
 const heatWarn=Number.isFinite(b.temperature)&&b.temperature>=40?' · Nhiệt độ cao':'';
 const rows=Object.entries(s.services).map(([name,v])=>`<tr><td class="titlecell">${esc(name)}</td><td>${serviceBadge(v)}</td><td class="muted mini mono">${esc((v.out||v.err||'').slice(0,120))}</td></tr>`).join('');
 const nodeRows=(s.nodeProcesses?.processes||[]).map(p=>`<tr><td class="titlecell">${esc(p.name)}</td><td class="mono">${p.pid}</td><td>${p.ppid}</td><td>${Number.isFinite(p.cpuPct)?p.cpuPct.toFixed(1)+'%':'—'}</td><td>${fmtBytes(p.rssBytes)}</td></tr>`).join('');
 const time=new Date().toLocaleTimeString('vi-VN');
 const ram=Math.round(100*(1-s.mem.available/s.mem.total));
 historySamples.push({time,ram,cpu:s.cpuPct,heat:b.temperature,rx:s.network?.rxPerSecond});
 if(historySamples.length>60)historySamples.shift();
 if(state.tab==='dashboard'){
  const services=Object.entries(s.services),running=v=>v?.ok&&String(v.out||'').startsWith('run:');
  const count=services.filter(([,v])=>running(v)).length;
  const warnings=[batteryWarn,heatWarn,s.disk?.available<s.disk?.total*.1?' · Dung lượng trống dưới 10%':''].join('');
  const metrics=[['Website',s.sites],['RAM',ram+'%'],['Còn trống',fmtBytes(s.disk?.available)],['CPU',Number.isFinite(s.cpuPct)?s.cpuPct+'%':'—'],['Pin',batteryPercent],['Nhiệt độ',batteryTemperature]];
  page('Tổng quan',`<section class="summary">
   <div class="eyebrow">CẬP NHẬT ${time}</div>
   <h2>${count}/${services.length} dịch vụ đang chạy</h2>
   <div>Uptime ${Math.floor(s.uptime/3600)} giờ · Node ${esc(s.node)}</div>
   <strong class="attention">${warnings}</strong>
   <div class="metrics">${metrics.map(([label,value])=>`<div>${label}<b>${esc(value)}</b></div>`).join('')}</div>
  </section>
  <div class="sectionhead"><h2>Truy cập nhanh</h2></div>
  <div class="btnrow">${btn('+ Website','create-site','primary')}${btn('Tải lên','quick-upload')}${btn('Backup','tab-backups')}${btn('+ Database','create-database')}${btn('Domain & Nginx','tab-domains')}</div>
  <p class="help" id="lastBackup">Đang kiểm tra bản sao…</p>
  <div class="sectionhead"><h2>Dịch vụ</h2>${btn('Xem logs','tab-services')}</div>
  <div class="serviceGrid">${services.map(([name,v])=>`<div><i class="${running(v)?'on':''}"></i>${esc(name.replace(/^mhs-/,''))}<small>${running(v)?'Đang chạy':'Cần kiểm tra'}</small></div>`).join('')}</div>
  <p class="help">Trạng thái tiến trình chưa xác nhận HTTPS công khai hoặc khả năng tự khởi động sau reboot.</p>
  ${access.remoteMonitorUrl?`<a href="${esc(access.remoteMonitorUrl)}" target="_blank" rel="noopener noreferrer">Mở Remote Monitor ↗</a>`:''}`);
  const label=$('#lastBackup');
  try{
   const last=(await req('/api/backups')).backups.find(item=>item.verified);
   label.textContent=last?'Bản sao đã xác minh gần nhất · '+(last.slug||'')+' · '+new Date(last.createdAt).toLocaleString('vi-VN'):'Chưa có bản sao đã xác minh trên máy.';
  }catch{label.textContent='Không đọc được danh sách bản sao.';}
  return;
 }
  page('Monitor',`<p class="help">Cập nhật ${time} · ${historySamples.length} mẫu gần nhất trong phiên</p>${trends()}<div class="grid">
 <div class="card stat"><div class="tag">WEBSITES</div><b>${s.sites}</b><small>Đang quản lý</small></div>
 <div class="card stat"><div class="tag">RAM ĐANG DÙNG</div><b>${fmtBytes(s.mem.total-s.mem.available)}</b><small>/ ${fmtBytes(s.mem.total)} RAM</small><div class="progress"><div style="width:${Math.round((s.mem.total-s.mem.available)*100/s.mem.total)}%"></div></div></div>
 <div class="card stat"><div class="tag">BỘ NHỚ TRỐNG</div><b>${fmtBytes(s.disk?.available)}</b><small>Trong ${fmtBytes(s.disk?.total)}</small></div>
 <div class="card stat"><div class="tag">CPU HIỆN TẠI</div><b>${s.cpuPct===null?'—':s.cpuPct+'%'}</b><small>Android 12 có thể chặn CPU toàn hệ thống</small></div><div class="card stat"><div class="tag">PIN ĐIỆN THOẠI</div><b>${esc(batteryPercent)}</b><small>${batteryMeta}${batteryWarn}</small></div>
 <div class="card stat"><div class="tag">NHIỆT ĐỘ PIN</div><b>${esc(batteryTemperature)}</b><small>${b.available?'Android Battery API · '+esc(b.health||''):'Không đọc được'}${heatWarn}</small></div>
 <div class="card stat"><div class="tag">NODE.JS</div><b>${esc(s.node)}</b><small>${esc(s.arch)} • local</small></div><div class="card stat"><div class="tag">UPTIME ANDROID</div><b>${Math.floor(s.uptime/3600)} giờ</b><small>Từ lần khởi động gần nhất</small></div></div>
 <div class="sectionhead"><h2>Dịch vụ máy chủ</h2>${btn('Xem logs','tab-services')}</div><div class="tablewrap"><table><thead><tr><th>Tên</th><th>Trạng thái</th><th>Chi tiết</th></tr></thead><tbody>${rows}</tbody></table></div>
 ${nodeRows?`<div class="sectionhead"><h2>Tiến trình Node.js</h2></div><div class="tablewrap"><table><thead><tr><th>Tên</th><th>PID</th><th>PPID</th><th>CPU</th><th>RAM</th></tr></thead><tbody>${nodeRows}</tbody></table></div>`:''}
 <div class="grid two" style="margin-top:16px"><div class="card"><h3>Mạng nhận</h3><b>${Number.isFinite(s.network?.rxPerSecond)?fmtBytes(s.network.rxPerSecond)+'/s':'—'}</b></div><div class="card"><h3>Mạng gửi</h3><b>${Number.isFinite(s.network?.txPerSecond)?fmtBytes(s.network.txPerSecond)+'/s':'—'}</b></div></div>
 ${access.remoteMonitorUrl?`<p><a href="${esc(access.remoteMonitorUrl)}" target="_blank" rel="noopener noreferrer">Mở Remote Monitor độc lập ↗</a></p>`:''}
 <div class="sectionhead"><h2>Hành động nhanh</h2></div><div class="btnrow">${btn('+ Tạo website','create-site','primary')}${btn('+ Tạo database','create-database')}${btn('Domain & Nginx','tab-domains')}</div>
 <p class="help">Panel chạy tại <code>127.0.0.1:9090</code>; truy cập bằng SSH forwarding hoặc Cloudflare Access được bảo vệ. Dịch vụ đang chạy không có nghĩa đã hoạt động ổn định sau reboot — hãy kiểm thử riêng.</p>`);
}


async function loadSites(){
 const generation=navigation,{sites}=await req('/api/sites');
 if(generation===navigation)state.sites=sites;
 return sites;
}
let selectedPath='';
let filesNavigation=0;
async function filesPage(){const generation=++filesNavigation,navGeneration=navigation;
 const isCurrent=()=>generation===filesNavigation&&navGeneration===navigation&&state.tab==='files';
 // Remove the old site's upload controls before the first network wait. A quick
 // file selection after changing sites must never target the previous site.
 page('File Manager','<p role="status">Đang tải trình quản lý file…</p>');
 const list=await loadSites();if(!isCurrent())return;
 if(!state.selectedSite||!list.some(s=>s.slug===state.selectedSite)){state.selectedSite=list[0]?.slug||'';state.dir='';state.selectedFile='';}
 if(!state.selectedSite){page('File Manager','<div class="empty">Chưa có website. Hãy tạo website trước khi quản lý file.</div>');return;}
 const slug=state.selectedSite,dir=state.dir,{renderFiles}=await import('/files-v21.js');if(!isCurrent())return;
 await renderFiles({container:$('#content'),sites:list,slug,dir,isCurrent,request:req,getCsrf:()=>state.csrf,notify:toast,onLocation:async(slug,dir)=>{if(!isCurrent()||!canLeave())return false;$('#content').disposeEditor?.();state.selectedSite=slug;state.dir=dir;await filesPage();}});
 if(isCurrent()&&list.find(s=>s.slug===slug)?.type==='node')$('#content').insertAdjacentHTML('afterbegin',`<div class="toolbar">${btn('Triển khai Node.js · Thư viện → Database → Khởi động','node-setup:'+slug,'primary')}</div>`);
}
async function editFile(filename){state.selectedFile=state.dir?state.dir+'/'+filename:filename;const content=await req(`/api/files/${state.selectedSite}/read?${qs({path:state.selectedFile})}`);const ro=state.sites.find(s=>s.slug===state.selectedSite)?.external&&['dist/server.cjs','package.json','package-lock.json'].includes(state.selectedFile);const el=$('#editor');el.innerHTML=`<div class="sectionhead" style="margin-top:0"><h2 class="mono">${esc(state.selectedFile)}</h2></div><textarea id="editText" spellcheck="false" ${ro?'readonly':''}></textarea>${ro?'<p class="help">File hệ thống được bảo vệ; dùng Deploy ZIP để cập nhật backend.</p>':`<div class="btnrow" style="margin-top:10px">${btn('Lưu thay đổi','file-save','primary')}${btn('Xóa file','file-delete','warn')}</div>`}`;$('#editText').value=content.text;}
async function databases(){const generation=navigation;const {databases:list}=await req('/api/databases');if(generation!==navigation)return;page('Databases',`<div class="sectionhead"><div><h2>MariaDB</h2><p>Database được quản lý cục bộ, không mở cổng 3306 ra Internet.</p></div>${btn('+ Database mới','create-database','primary')}</div><div class="tablewrap"><table><thead><tr><th>Database</th><th>Hành động</th></tr></thead><tbody>${list.map(name=>`<tr><td class="titlecell mono">${esc(name)}</td><td><div class="btnrow">${btn('Xem tables','db-tables:'+name)}${btn('Backup SQL','db-backup:'+name)}${btn('Restore SQL','db-restore:'+name,'tiny warn')}</div></td></tr>`).join('')||'<tr><td colspan="2" class="empty">Chưa có database ứng dụng</td></tr>'}</tbody></table></div><div class="info" style="margin-top:18px">Khi tạo database mới, tên người dùng và mật khẩu được hiển thị <b>một lần duy nhất</b>. Root MariaDB được dùng qua socket nội bộ cho các tác vụ quản trị.</div>`);}
function canLeave(){
 return !$('#content').hasDraft?.() || confirm('Bạn có thay đổi chưa lưu. Bỏ thay đổi và tiếp tục?');
}
window.addEventListener('beforeunload',event=>{
 if($('#content').hasDraft?.()){event.preventDefault();event.returnValue=true;}
});
async function nav(tab){
 more(false);
 if(!canLeave())return;
 window.scrollTo(0,0);
 $('#content').disposeEditor?.();
 delete $('#content').disposeEditor;
 delete $('#content').hasDraft;
 $('#content').onclick=null;
 page('Đang tải…','<p role="status">Đang tải dữ liệu…</p>');
 const generation=++navigation;state.tab=tab;$('#navigation').querySelectorAll('button').forEach(b=>{
  b.classList.toggle('active',b.id==='moreNav'?Boolean($('#moreItems [data-tab="'+tab+'"]')):b.dataset.tab===tab);
  if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });try{await ({dashboard,sites,files:filesPage,databases,services,monitor:dashboard,backups,domains,settings}[tab]||dashboard)();}catch(e){if(generation!==navigation)return;page('Lỗi',`<div class="info danger">${esc(e.message)}</div>`);}}
async function sites(){const generation=navigation;const list=await loadSites(),domainStatus=await req('/api/domain-status');if(generation!==navigation)return;const publication=slug=>domainStateLabel(domainStatus.sites.find(d=>d.slug===slug)?.state);const options=values=>[...new Set(values)].map(v=>`<option>${esc(v)}</option>`).join('');
 page('Websites',`<div class="sectionhead"><h2 id="siteCount">Website (${list.length})</h2>${btn('+ Website mới','create-site','primary')}</div>
 <div class="filters">
 <input type="search" id="siteQuery" placeholder="Tìm tên miền hoặc mã website" aria-label="Tìm website">
 <select id="siteKind" aria-label="Loại website"><option value="">Mọi loại</option>${options(list.map(s=>s.type))}</select>
 <select id="siteState" aria-label="Trạng thái DNS"><option value="">Mọi trạng thái</option>${options(list.map(s=>publication(s.slug)))}</select></div>
 <div class="siteGrid">${list.map(s=>`<article class="card website">
 <h3>${esc(s.hostname)}</h3><small>${esc(s.type)}</small>
 <p>${esc(s.slug)} · ${esc(publication(s.slug))}</p>
 <div class="btnrow">${btn('Site','manage-site:'+s.slug)}${btn('Files','site-files:'+s.slug)}${btn('Xuất bản / HTTPS','site-publish:'+s.slug)}<a class="tiny" href="https://${esc(s.hostname)}/" target="_blank" rel="noopener noreferrer">Mở web</a></div>
 <details><summary>Thao tác khác</summary><div class="btnrow">${s.restorePhase&&!['DONE','ROLLED_BACK'].includes(s.restorePhase)?btn('Khôi phục restore','recover-restore:'+s.slug,'tiny warn'):''}${btn('Sửa cấu hình','edit-site:'+s.slug)}${s.type==='wordpress'?btn('Cài WordPress','wp-install:'+s.slug):''}${btn('Upload ZIP / dist','zip:'+s.slug)}${btn('Kiểm HTTP','health:'+s.slug)}${btn('Rollback code','rollback:'+s.slug)}${btn('Backup','backup-site:'+s.slug)}${btn('Xóa','delete-site:'+s.slug,'tiny warn')}</div></details></article>`).join('')}</div>
 <p id="emptySites" ${list.length?'hidden':''}>Không có website phù hợp.</p><p class="help">Thêm website → nhập subdomain và loại web → xem cấu hình → xuất bản. Kết nối API Cloudflare một lần tại mục Cloudflare; chưa kết nối thì site chỉ chạy trên máy. ZIP chỉ từ nguồn bạn tin cậy; không build source trên điện thoại.</p>`);
 const cards=document.querySelectorAll('.website');
 $('.filters').oninput=()=>{
  const q=$('#siteQuery').value.toLowerCase().trim(),kind=$('#siteKind').value,status=$('#siteState').value;
  let count=0;
  cards.forEach((card,i)=>{
   const s=list[i];
   card.hidden=!(s.hostname+' '+s.slug).toLowerCase().includes(q)||!!(kind&&s.type!==kind||status&&publication(s.slug)!==status);
   if(!card.hidden)count++;
  });
  $('#emptySites').hidden=!!count;
  $('#siteCount').textContent='Website ('+count+')';
 };
}
async function websiteWorkspace(slug,view='home'){const generation=navigation;
 const list=await loadSites(),s=list.find(s=>s.slug===slug);if(generation!==navigation)return;if(!s)throw Error('Không tìm thấy website');state.selectedSite=slug;
 page('Website · '+s.hostname,`<div class="card"><h2>${esc(s.hostname)}</h2><p>${esc(s.type)} · ${esc(s.slug)} · ${s.database?'DB: '+esc(s.database):'Chưa gắn database'}</p><div class="btnrow">${btn('Files / Deploy','site-files:'+slug)}${s.database?btn('Database · Adminer','site-db:'+slug):btn('Tạo database cho site','site-create-db:'+slug)}${btn('Xuất bản / HTTPS','site-publish:'+slug)}${btn('Backup site','backup-site:'+slug)}${btn('Bản sao / Restore','tab-backups')}${btn('Logs','log:'+(s.type==='node'?'mhs-site-'+slug:'mhs-nginx'))}${btn('HTTP / Monitor','health:'+slug)}${btn('Settings','edit-site:'+slug)}${s.type==='node'?btn('Triển khai Node.js','node-setup:'+slug)+btn('Restart','restart:mhs-site-'+slug):''}</div><p class="help">Adminer dùng user database của site, không phải root. Dữ liệu SQL thay đổi không rollback bằng code; backup trước thao tác lớn.</p></div>${view==='database'?`<iframe title="Database ${esc(slug)}" src="/api/sites/${esc(slug)}/database-admin" referrerpolicy="no-referrer" style="width:100%;height:75vh;border:0;margin-top:14px;background:white"></iframe>`:''}`);
}
async function services(){const generation=navigation;const {services:list}=await req('/api/services');if(generation!==navigation)return;page('Dịch vụ',`<div class="tablewrap"><table><thead><tr><th>Dịch vụ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${Object.entries(list).map(([name,s])=>`<tr><td>${esc(name)}</td><td>${serviceBadge(s)}</td><td><div class="btnrow">${btn('Logs','log:'+name)}${name==='mhs-panel'?'':btn('Start','up:'+name)+btn('Restart','restart:'+name)+btn('Stop','down:'+name,'tiny warn')}</div></td></tr>`).join('')}</tbody></table></div><p class="help">Dừng Nginx/SQL/Tunnel làm gián đoạn website. Panel được giữ để khôi phục. Restart khi crash do runit; Android cần cho phép chạy nền.</p>`);}
async function backups(){const generation=navigation;const {backups:list}=await req('/api/backups');if(generation!==navigation)return;state.backups=list;page('Backup & Restore',`<div class="info">Backup theo site gồm files + SQL nếu có DB, kèm checksum. Không chứa wp-config / .env / Node environment. SQL transaction và files lấy riêng: tạm dừng ghi nếu cần snapshot đồng nhất tuyệt đối. Restore tạo safety backup; PHP site sẽ tạm dừng PHP-FPM chung trong lúc apply.</div><div class="toolbar">${btn('Upload backup MHS','upload-backup','primary')}</div><div class="tablewrap"><table><thead><tr><th>Bản sao</th><th>Dung lượng</th><th>Thao tác</th></tr></thead><tbody>${list.map(b=>`<tr><td>${esc(b.name)}<br><small>${b.verified?'Checksum verified':'SQL export'}</small></td><td>${fmtBytes(b.size)}</td><td>${btn('Tải xuống','download:'+b.name)}${b.verified?btn('Restore site','restore-site:'+b.name,'tiny warn'):''}</td></tr>`).join('')||'<tr><td colspan="3">Chưa có backup</td></tr>'}</tbody></table></div>`);const container=document.createElement('div');$('#content').prepend(container);
 const {mountBackup}=await import('/backup-v21.js');if(generation!==navigation)return;await mountBackup({container,request:req,sites:await loadSites(),notify:toast});}
async function domains(){const generation=navigation;const d=await req('/api/domains'),a=await req('/api/remote-access');if(generation!==navigation)return;page('Cloudflare',`<div class="info">Internet: đăng nhập Cloudflare Access một lần để vào Panel. Local9090 dùng mật khẩu Admin. Monitor độc lập qua Access riêng, không cần phiên Panel.</div><div class="sectionhead"><h2>Hostname / origin</h2></div><pre>${esc([a.remoteHostname?a.remoteHostname+' → http://127.0.0.1:9093 (Panel SSO)':'',a.remoteMonitorHostname?a.remoteMonitorHostname+' → http://127.0.0.1:9092 (Monitor)':'',...d.sites.map(s=>s.hostname+' → '+s.serviceUrl)].filter(Boolean).join('\n')||'Chạy mhs cloudflare để cấu hình')}</pre><div class="card"><h3>Thiết lập trên điện thoại</h3><p><code>mhs cloudflare</code> hoặc <code>mhs setup remote</code></p><p class="help">Wizard tiếng Việt lưu cấu hình local và chỉ rõ bước Cloudflare cần làm thủ công. Chẩn đoán: <code>mhs doctor</code>. Không publish9090/9091 và không dùng tài nguyên MHC.</p>${a.remoteMonitorUrl?`<a href="${esc(a.remoteMonitorUrl)}" target="_blank" rel="noopener noreferrer">Mở Remote Monitor ↗</a>`:''}</div>`);const container=document.createElement('div');$('#content').prepend(container);
 const {mountDomains}=await import('/domains-v21.js');if(generation!==navigation)return;await mountDomains({container,request:req,notify:toast});}
async function settings(){page('Cài đặt',`<div class="card"><h2>Mini Hosting Single</h2><p>Panel gốc 9090 • một điện thoại • không điều phối Cluster.</p><p>Local: <code>http://127.0.0.1:9090</code>. Qua PC dùng SSH forwarding. Không mở Panel/SQL ra Internet.</p><p>Đổi mật khẩu: <code>mhs reset-password</code>. Nâng cấp/rollback: xem docs/INSTALL.md.</p><p>CPU/pin/mạng có thể hiển thị — nếu Android không cấp quyền; không phải giá trị 0.</p></div>`);}
async function downloadBackup(name){const r=await fetch('/api/backups/download?'+qs({name}));if(!r.ok)throw Error('Tải backup thất bại');const url=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
async function action(key,el){const [kind,...parts]=key.split(':'),v=parts.join(':');
 if(kind==='quick-upload'){await nav('files');$('#uploadPanel')?.setAttribute('open','');return;}
 if(kind==='site-publish')return siteUi.publish(v);
 if(kind==='site-preview')return siteUi.publish(v,{preview:true});
 if(kind==='site-verify')return siteUi.verify(v);
 if(kind==='site-cloudflare'){closeModal();await nav('domains');return $('#content [data-domain="config"]')?.click();}
 if(kind==='site-done'){closeModal();return nav('sites');}
 if(kind==='manage-site')return websiteWorkspace(v);
 if(kind==='site-db')return websiteWorkspace(v,'database');
 if(kind==='site-files'){state.selectedSite=v;state.dir='';return nav('files');}
 if(kind==='site-create-db'){const name=prompt('Tên database mới cho '+v,'db_'+v.replaceAll('-','_').slice(0,22));if(!name||prompt('Nhập '+v+' để tạo database mới (không ghi đè database đã có)')!==v)return;const result=await req('/api/sites/'+v+'/database',{method:'POST',body:{name,confirm:v}});return modal('Lưu thông tin khôi phục riêng — chỉ hiển thị lần này',`<pre>${esc(JSON.stringify(result,null,2))}</pre><p class="help">Giữ ở nơi riêng, không gửi chat/log. Khi dùng Adminer không cần nhập mật khẩu DB và không dùng root.</p>`);}
 if(kind==='tab-backups')return nav('backups');
 if(key==='create-site')return siteUi.open();
 if(key==='create-database')return modal('Database mới',`<form id="dbForm">${input('name','Tên database','demo_db')}<button class="primary">Tạo</button></form>`);
 if(kind==='tab-services')return nav('services');if(kind==='tab-domains')return nav('domains');
 if(kind==='file-open'){if(el.dataset.dir==='1'){state.dir=[state.dir,el.dataset.name].filter(Boolean).join('/');return filesPage();}return editFile(el.dataset.name);}
 if(key==='folder-up'){state.dir=state.dir.split('/').slice(0,-1).join('/');return filesPage();}
 if(key==='file-upload')return $('#filePicker').click();
 if(key==='file-mkdir'){const name=prompt('Tên thư mục');if(name)await req(`/api/files/${state.selectedSite}/mkdir`,{method:'POST',body:{path:[state.dir,name].filter(Boolean).join('/')}});return filesPage();}
 if(key==='file-save'){await req(`/api/files/${state.selectedSite}/write?${qs({path:state.selectedFile})}`,{method:'PUT',body:$('#editText').value,raw:true});return toast('Đã lưu');}
 if(key==='file-delete'){if(confirm('Xóa '+state.selectedFile+'?'))await req(`/api/files/${state.selectedSite}/delete`,{method:'POST',body:{path:state.selectedFile,confirm:state.selectedFile}});return filesPage();}
 if(kind==='edit-site'){const site=state.sites.find(s=>s.slug===v);return modal('Cấu hình — '+v,`<form id="editSiteForm" data-site="${esc(v)}">${input('hostname','Hostname','',site.hostname)}${site.type==='node'?input('entry','Entrypoint','',site.entry)+input('port','Port nội bộ','',site.port,'number')+'<div class="inputgroup"><label>Environment JSON (để trống giữ nguyên; {} xóa các biến)</label><textarea name="environment" placeholder="{&quot;NODE_ENV&quot;:&quot;production&quot;}"></textarea></div>':''}<p class="help">Thư mục site giữ nguyên. DNS/Tunnel không tự đổi khi sửa hostname.</p><button class="primary">Lưu cấu hình</button></form>`);}
 if(kind==='wp-install'){const d=await req('/api/wordpress/versions');return modal('Cài WordPress — '+v,`<form id="wpInstallForm" data-site="${esc(v)}"><p class="help">Chỉ site/DB mới trống. Core tải từ WordPress.org, kiểm checksum rồi tạo quản trị riêng. Không dùng để ghi đè website đã có.</p><div class="inputgroup"><label>Phiên bản</label><select name="version">${d.versions.map(v=>'<option>'+esc(v)+'</option>').join('')}</select></div>${input('username','WordPress admin','','siteadmin')}${input('password','Mật khẩu mới (ít nhất 16 ký tự)','','','password')}${input('email','Email quản trị','','','email')}${input('title','Tên website')}<button class="primary">Cài WordPress</button></form>`);}
 if(kind==='zip'){state.selectedSite=v;state.dir='';return nav('files');}
 if(kind==='recover-restore'){if(prompt('Nhập '+v+' để khôi phục safety backup trước restore bị gián đoạn')===v)await req(`/api/sites/${v}/recover-restore`,{method:'POST',body:{confirm:v}});return sites();}
 if(kind==='health'){const d=await req(`/api/sites/${v}/health`);return modal('HTTP check',`<pre>${esc(JSON.stringify(d,null,2))}</pre>`);}
 if(kind==='rollback'){if(confirm('Khôi phục code trước của '+v+'? Database giữ nguyên.'))await req(`/api/sites/${v}/rollback`,{method:'POST',body:{confirm:v}});return sites();}
 if(kind==='backup-site'){const d=await req(`/api/sites/${v}/backup`,{method:'POST'});toast('Đã backup '+d.file);return nav('backups');}
 if(kind==='delete-site'){if(prompt('Nhập '+v+' để chuyển website vào trash')===v)await req('/api/sites/'+v,{method:'DELETE',body:{confirm:v}});return sites();}
 if(kind==='restore-site'){const b=state.backups.find(b=>b.name===v);return modal('Restore website',`<form id="siteRestoreForm" data-name="${esc(v)}" data-sha="${esc(b.sha256)}" data-site="${esc(b.slug)}"><div class="info danger">Thay files + SQL của site ${esc(b.slug)} bằng backup này. Site đích phải cùng slug/type. Safety backup được tạo trước; giữ credentials local.</div>${input('confirm','Nhập '+b.slug+' để xác nhận')}<button class="primary">Backup an toàn rồi restore</button></form>`);}
 if(key==='upload-backup')return modal('Nhập backup MHS',`<form id="backupUploadForm"><input type="file" name="file" accept=".gz" required><p class="help">MHS .mhs.gz tối đa256MiB; chỉ nhập backup độc lập tin cậy, không nhận Cluster. SHA256 được tính tại trình duyệt.</p><button class="primary">Upload & kiểm checksum</button></form>`);
 if(kind==='download')return downloadBackup(v);
 if(['up','down','restart'].includes(kind)){if(confirm(kind+' '+v+'?'))await req(`/api/services/${v}/action`,{method:'POST',body:{action:kind}});return services();}
 if(kind==='log'){const d=await req(`/api/services/${v}/log`);return modal('Logs',`<pre>${esc(d.log)}</pre>`);}
 if(kind==='node-setup')return nodeUi.open(v);
 if(kind==='db-backup'){await req(`/api/databases/${v}/backup`,{method:'POST'});return nav('backups');}
 if(kind==='db-tables'){const d=await req(`/api/databases/${v}/tables`);return modal('Tables',`<pre>${esc(d.tables.join('\n'))}</pre>`);}
 if(kind==='db-restore')return sqlUi.open(v);
}
function more(open){
 $('#moreNav').setAttribute('aria-expanded',String(open));
 $('.sidebar').classList.toggle('open',open);
}
$('#moreNav').onclick=()=>more(!$('.sidebar').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('.sidebar'))more(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')more(false);});
$('#navigation').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)nav(b.dataset.tab);});
$('#refreshBtn').addEventListener('click',()=>nav(state.tab));
let refreshing=false;setInterval(async()=>{if(!state.user||document.hidden||refreshing||!['dashboard','monitor'].includes(state.tab))return;refreshing=true;try{await dashboard();}catch{}finally{refreshing=false;}},30000);
$('#logoutBtn').addEventListener('click',async()=>{if(!canLeave())return;const d=await req('/api/logout',{method:'POST'});state.user=null;
 $('#content').disposeEditor?.();$('#content').replaceChildren();more(false);
 if(d.logoutUrl){window.location.assign(d.logoutUrl);return;}showLogin();});
$('#modalClose').addEventListener('click',closeModal);$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});
$('#loginForm').addEventListener('submit',async e=>{e.preventDefault();try{await busy(e.submitter,async()=>{const d=await req('/api/login',{method:'POST',body:{username:$('#username').value,password:$('#password').value}});state.csrf=d.csrf;state.user='admin';$('#password').value='';showPanel();});}catch{}});
$('#content').addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(el)try{await busy(el,()=>action(el.dataset.action,el));}catch{}});
$('#modalBody').addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(el)try{closeModal();await busy(el,()=>action(el.dataset.action,el));}catch{}});
$('#content').addEventListener('change',async e=>{try{if(e.target.id==='fileSite'){state.selectedSite=e.target.value;state.dir='';await filesPage();}if(e.target.id==='filePicker'){const f=e.target.files[0];if(f){await req(`/api/files/${state.selectedSite}/write?${qs({path:[state.dir,f.name].filter(Boolean).join('/')})}`,{method:'PUT',body:f,raw:true});await filesPage();}}}catch(err){toast(err.message,true);}});
$('#modalBody').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));try{await busy(e.submitter,async()=>{
 if(f.id==='editSiteForm'){const body={hostname:d.hostname};if(d.entry){body.entry=d.entry;body.port=Number(d.port);if(d.environment.trim())body.environment=JSON.parse(d.environment);}await req('/api/sites/'+f.dataset.site,{method:'PATCH',body});closeModal();return sites();}
 if(f.id==='wpInstallForm'){const v=await req('/api/sites/'+f.dataset.site+'/wordpress',{method:'POST',body:{...d,confirm:f.dataset.site}});modal('WordPress đã cài',`<p>Đăng nhập: ${esc(v.login)}</p><p class="help">Chỉ truy cập được qua Internet sau khi bạn cấu hình Tunnel/hostname riêng.</p>`);return;}
 if(f.id==='siteRestoreForm'){await req('/api/sites/'+f.dataset.site+'/restore',{method:'POST',body:{backup:f.dataset.name,sha256:f.dataset.sha,confirm:d.confirm}});closeModal();toast('Đã restore website');return backups();}
 if(f.id==='backupUploadForm'){if(d.file.size>256*1024*1024)throw Error('Backup quá256MiB');const sum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await d.file.arrayBuffer()))).map(n=>n.toString(16).padStart(2,'0')).join('');await req('/api/backups/upload?sha256='+sum,{method:'POST',body:d.file,raw:true});closeModal();return backups();}
 if(f.id==='siteForm')return siteUi.create(f,d);
 if(f.id==='sitePublishForm'){await siteUi.apply(f,d);return nav('sites');}
 if(f.id==='dbForm'){const v=await req('/api/databases',{method:'POST',body:d});return modal('Lưu credentials ngay',`<pre>${esc(JSON.stringify(v,null,2))}</pre>`);}
 if(f.id==='zipForm'){await req(`/api/sites/${f.dataset.site}/zip`,{method:'POST',body:d.file,raw:true});closeModal();return sites();}
 if(f.id==='restoreForm')return sqlUi.submit(f,d.file,d.confirm);
 if(f.id==='nodeSetupForm')return nodeUi.submit(f,d,e.submitter?.value);
 });}catch{}});
(async()=>{try{const s=await req('/api/session');if(s.loggedIn){state.authMode=s.authMode;state.csrf=s.csrf;state.user=s.user;$('#logoutBtn').textContent=s.authMode==='access-sso'?'Đăng xuất Access':'Đăng xuất';showPanel();}else showLogin();}catch{showLogin();}})();
