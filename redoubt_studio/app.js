
// In-app editing and confirmation dialogs (no browser prompt/confirm/alert).
function studioDialog(message,initialValue,kind='text'){return new Promise(resolve=>{
 const d=document.getElementById('studioDialog'),heading=document.getElementById('studioDialogHeading'),field=document.getElementById('studioDialogField'),buttons=document.getElementById('studioDialogButtons');
 heading.textContent=message;field.hidden=kind==='confirm';field.value=initialValue||'';field.spellcheck=true;
 buttons.innerHTML='';let settled=false;const finish=v=>{if(settled)return;settled=true;d.close();resolve(v)};
 const cancel=document.createElement('button');cancel.textContent='Cancel';cancel.type='button';cancel.onclick=()=>finish(kind==='confirm'?false:null);buttons.append(cancel);
 const ok=document.createElement('button');ok.textContent=kind==='confirm'?'Confirm':'Save';ok.type='button';ok.className='primary';ok.onclick=()=>finish(kind==='confirm'?true:field.value);buttons.append(ok);
 d.oncancel=e=>{e.preventDefault();finish(kind==='confirm'?false:null)};d.showModal();if(kind!=='confirm'){field.focus();field.select()}else ok.focus();
 })}
function studioNotice(message){const el=document.getElementById('studioToast');el.textContent=message;el.hidden=false;clearTimeout(studioNotice.timer);studioNotice.timer=setTimeout(()=>el.hidden=true,4500)}
const KEY='redoubt-studio-v1',CHANNEL='redoubt-live';const bc='BroadcastChannel'in window?new BroadcastChannel(CHANNEL):null;const $=id=>document.getElementById(id);let db;try{db=JSON.parse(localStorage.getItem(KEY))}catch{}if(!db||!db.shows)db={current:'default',shows:[{id:'default',name:'Untitled show',clips:[],cued:null,live:null}]};let show=()=>db.shows.find(s=>s.id===db.current)||db.shows[0];let stageWindow=null;db.archive=Array.isArray(db.archive)?db.archive:[];function archiveClip(c){if(!c?.url)return;const url=c.url.trim();if(!url)return;const signature=c.type==='youtube'?JSON.stringify(c.segments||[]):'';const existing=db.archive.find(a=>a.url===url&&(a.type==='youtube'?JSON.stringify(a.segments||[]):'')===signature);if(existing){existing.title=c.title||existing.title;existing.type=c.type||existing.type;existing.lastSeen=new Date().toISOString();if(c.type==='youtube')existing.segments=structuredClone(c.segments||[])}else db.archive.push({url,title:c.title||url,type:c.type||classify(url),added:new Date().toISOString(),lastSeen:new Date().toISOString(),...(c.type==='youtube'?{segments:structuredClone(c.segments||[])}:{})})}function archiveAll(){for(const sh of db.shows)for(const c of sh.clips)archiveClip(c)}archiveAll();const save=()=>{archiveAll();localStorage.setItem(KEY,JSON.stringify(db));bc?.postMessage({type:'update',show:show()});window.redoubtCloud?.schedule()};const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));function classify(url){try{let u=new URL(url),h=u.hostname.replace(/^www\./,'');if(h==='youtu.be'||h.endsWith('youtube.com')||h.endsWith('youtube-nocookie.com'))return 'youtube';if(h==='x.com'||h==='twitter.com'||h.endsWith('.x.com'))return 'x';if(h==='instagram.com')return 'instagram';return 'article'}catch{return 'article'}}function youtubeId(url){try{const u=new URL(url);if(u.hostname.includes('youtu.be'))return u.pathname.split('/')[1];if(u.pathname.startsWith('/shorts/')||u.pathname.startsWith('/embed/')||u.pathname.startsWith('/live/'))return u.pathname.split('/')[2];return u.searchParams.get('v')}catch{return null}}function embedUrl(c){if(c.type==='youtube'){const id=youtubeId(c.url);if(!id)return null;let t=0;try{const u=new URL(c.url);const raw=u.searchParams.get('t')||u.searchParams.get('start')||'0';t=/^\d+$/.test(raw)?+raw:([...raw.matchAll(/(\d+)(h|m|s)/g)].reduce((a,m)=>a+(+m[1])*({h:3600,m:60,s:1}[m[2]]),0))}catch{}return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&playsinline=1&start=${t}`}return c.url}function xId(url){try{const u=new URL(url);if(!/(^|\.)(x|twitter)\.com$/i.test(u.hostname))return null;return u.pathname.match(/\/status\/(\d+)/)?.[1]||null}catch{return null}}
function xEmbed(c,mode='post'){const id=xId(c.url);if(!id)return `<div class="sourceFallback"><h2>${escapeHtml(c.title)}</h2><p>Unable to identify the X post.</p><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener">Open source ↗</a></div>`;return `<div class="xEmbedShell" data-x-id="${id}" data-x-mode="${mode}"><div class="xMount"><div class="placeholder">Loading X ${mode==='video'?'video':'post'}…</div></div><div class="xFallback" hidden><p>${mode==='video'?'A standalone video may not be available for this post.':'This X post could not be embedded. Brave Shields or post permissions may be blocking it.'}</p><a href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">Open original post ↗</a></div></div>`}
function loadXEmbeds(root=document){root.querySelectorAll('.xEmbedShell:not([data-loaded])').forEach(shell=>{shell.dataset.loaded='1';const id=shell.dataset.xId,mode=shell.dataset.xMode,mount=shell.querySelector('.xMount'),fallback=shell.querySelector('.xFallback');const fail=()=>{mount.innerHTML='';fallback.hidden=false};const run=()=>{if(!window.twttr?.widgets){fail();return}let action=mode==='video'?window.twttr.widgets.createVideo:window.twttr.widgets.createTweet;if(typeof action!=='function'){fail();return}Promise.resolve(action.call(window.twttr.widgets,id,mount,{theme:'dark',align:'center',conversation:'none',dnt:true})).then(el=>{if(!el){fail();return}const placeholder=mount.querySelector('.placeholder');if(placeholder)placeholder.remove()}).catch(fail)};if(window.twttr?.ready)window.twttr.ready(run);else{let n=0;const timer=setInterval(()=>{if(window.twttr?.ready){clearInterval(timer);window.twttr.ready(run)}else if(++n>35){clearInterval(timer);fail()}},200)}})}
function renderMedia(c,preview=false){if(!c)return '<div class="placeholder">Select a clip to preview it.</div>';if(c.type==='slide')return slideMarkup(c);if(c.type==='image')return `<img class="stageImage" src="${escapeHtml(c.imageData)}" alt="${escapeHtml(c.title)}" style="object-fit:${c.fit==='fill'?'cover':'contain'}">`;if(c.type==='notes')return `<div class="notes">${escapeHtml(c.text)}</div>`;if(c.type==='youtube'){const url=embedUrl(c);return url?`<iframe src="${escapeHtml(url)}" title="${escapeHtml(c.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:'<div class="placeholder">Invalid YouTube URL</div>'}if(c.type==='x')return xEmbed(c,'post');if(c.type==='instagram')return instagramMarkup(c);return `<iframe class="articleFrame" src="${escapeHtml((show().articleMode||'reader')==='reader'?'reader.html?url='+encodeURIComponent(c.url):c.url)}" title="${escapeHtml(c.title)}" referrerpolicy="strict-origin-when-cross-origin"></iframe>`}function render(){const s=show();$('showName').value=s.name;$('showDate').value=s.date||'';$('showSelect').innerHTML=db.shows.map(x=>`<option value="${escapeHtml(x.id)}" ${x.id===s.id?'selected':''}>${escapeHtml(x.name)}</option>`).join('');$('count').textContent=`(${s.clips.length})`;$('queue').innerHTML=s.clips.map((c,i)=>`<div class="clip ${s.cued===c.id?'cued':''} ${s.live===c.id?'live':''}" data-id="${c.id}" draggable="true"><span class="handle" title="Drag to reorder">⋮⋮</span><span class="num">${i+1}</span><div class="clipinfo" data-cue="${c.id}"><b>${escapeHtml(c.title)}</b><small>${escapeHtml(c.type.toUpperCase())}</small></div><button class="mini liveNow" data-live-now="${c.id}" title="Send this clip straight to Live Stage">▶ Live</button><button class="mini" data-edit="${c.id}" title="Edit title">✎</button><button class="mini danger" data-remove="${c.id}" title="Remove">×</button></div>`).join('')||'<p class="hint">No clips yet. Paste a URL above.</p>';let cued=s.clips.find(c=>c.id===s.cued),live=s.clips.find(c=>c.id===s.live);$('cuedLabel').textContent=cued?.title||'None';$('liveLabel').textContent=live?.title||'Blank';$('take').disabled=!cued;$('status').textContent=live?'● Stage live':'Stage blank';$('previewBody').outerHTML=`<div id="previewBody" style="width:100%;height:100%;display:flex;align-items:stretch;justify-content:center">${renderMedia(cued,true)}</div>`;loadXEmbeds($('previewBody'));$('xControls').hidden=live?.type!=='x';$('xMode').value=s.xMode||'post';save()}function cue(id){show().cued=id;render()}function take(){if(!show().cued)return;show().live=show().cued;render();stageCommand('take')}function blank(){show().live=null;render()}function setXMode(mode){show().xMode=mode;save();$('xMode').value=mode}function openStage(){const url=new URL('stage.html',location.href).href;if(stageWindow&&!stageWindow.closed){stageWindow.focus()}else{stageWindow=window.open(url,'redoubt-live-stage');if(!stageWindow)studioNotice('Please allow popups for this site to open the Live Stage.')}save()}$('openStage').onclick=openStage;$('reopen').onclick=openStage;$('take').onclick=take;$('blank').onclick=blank;$('xMode').onchange=e=>setXMode(e.target.value);$('addForm').onsubmit=e=>{e.preventDefault();let url=$('url').value.trim();const type=classify(url),title=$('title').value.trim()||({youtube:'YouTube video',x:'X post',instagram:'Instagram post',article:'Web article'}[type]);let c={id:crypto.randomUUID(),url,title,type};insertClip(c);$('url').value='';$('title').value='';render();if(type==='youtube')openYoutubeEditor(c)};$('addText').onclick=()=>openSlideEditor();$('queue').onclick=async e=>{let b=e.target.closest('[data-remove],[data-edit],[data-live-now]');let row=e.target.closest('.clip');if(!row)return;let s=show(),id=row.dataset.id,c=s.clips.find(x=>x.id===id);if(!c)return;if(!b){cue(id);return;}if(b.dataset.liveNow){s.cued=id;s.live=id;render();stageCommand('take');return;}if(b.dataset.edit){if(c.type==='slide'||c.type==='notes'){openSlideEditor(c);return}if(c.type==='youtube'){openYoutubeEditor(c);return}if(c.type==='image'){const title=await studioDialog('Image title:',c.title);if(title?.trim())c.title=title.trim();const fit=await studioDialog('Fill the stage (crop if needed)? Cancel = Fit entire image.','', 'confirm');c.fit=fit?'fill':'fit';render();return}let title=await studioDialog('Clip title:',c.title);if(title?.trim()){c.title=title.trim();render()}}if(b.dataset.remove&&await studioDialog(`Remove "${c.title}"?`,'', 'confirm')){s.clips=s.clips.filter(x=>x.id!==id);if(s.cued===id)s.cued=null;if(s.live===id)s.live=null;render()}};let dragged=null;$('queue').addEventListener('dragstart',e=>{dragged=e.target.closest('.clip')?.dataset.id;e.dataTransfer.effectAllowed='move'});$('queue').addEventListener('dragover',e=>{if(e.target.closest('.clip'))e.preventDefault()});$('queue').addEventListener('drop',e=>{e.preventDefault();let target=e.target.closest('.clip')?.dataset.id;if(!dragged||!target||dragged===target)return;let arr=show().clips,a=arr.findIndex(c=>c.id===dragged),b=arr.findIndex(c=>c.id===target);arr.splice(b,0,arr.splice(a,1)[0]);dragged=null;render()});$('showDate').onchange=e=>{show().date=e.target.value;render();renderHistory()};$('showName').onchange=e=>{show().name=e.target.value.trim()||'Untitled show';render()};$('showSelect').onchange=e=>{db.current=e.target.value;render();renderHistory();renderLibrary()};$('newShow').onclick=async ()=>{let name=await studioDialog('Name the new show:','New show');if(!name)return;let id=crypto.randomUUID();db.shows.push({id,name,clips:[],cued:null,live:null});db.current=id;render();renderHistory();renderLibrary()};$('deleteShow').onclick=async ()=>{if(!await studioDialog(`Delete "${show().name}" and all its clips?`,'', 'confirm'))return;db.shows=db.shows.filter(x=>x.id!==db.current);if(!db.shows.length)db.shows=[{id:crypto.randomUUID(),name:'Untitled show',clips:[],cued:null,live:null}];db.current=db.shows[0].id;render();renderHistory();renderLibrary()};document.addEventListener('keydown',e=>{if(document.activeElement?.isContentEditable||document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;if(/^[1-9]$/.test(e.key)){let c=show().clips[+e.key-1];if(c)cue(c.id)}else if(e.key==='Enter')take();else if(e.key==='Escape')blank()});render();

// v5: show history and cross-show link library (keeps v1 localStorage format).
const tabs=[...document.querySelectorAll('[data-tab]')];
function switchTab(name){for(const t of tabs){const selected=t.dataset.tab===name;t.classList.toggle('active',selected);t.setAttribute('aria-selected',String(selected))}for(const [key,id] of [['control','controlView'],['history','historyView'],['library','libraryView']])$(id).hidden=key!==name;if(name==='history')renderHistory();if(name==='library')renderLibrary()}
tabs.forEach(t=>t.addEventListener('click',()=>switchTab(t.dataset.tab)));
const fmtDate=s=>s?.date?new Date(s.date+'T12:00:00').toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}):'No date set';
function renderHistory(){const sorted=[...db.shows].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||a.name.localeCompare(b.name));$('historyList').innerHTML=sorted.map(s=>`<div class="record ${s.id===db.current?'current':''}"><div class="recordText"><b>${escapeHtml(s.name)}</b><small>${escapeHtml(fmtDate(s))} · ${s.clips.length} clip${s.clips.length===1?'':'s'}${s.id===db.current?' · Currently selected':''}</small></div><div class="recordActions"><button data-history-open="${escapeHtml(s.id)}" class="primary">Open Control Room</button><button data-history-rename="${escapeHtml(s.id)}">Rename</button><button data-history-date="${escapeHtml(s.id)}">Set date</button></div></div>`).join('')||'<div class="emptyState">No shows yet.</div>'}
$('historyList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.historyOpen||b.dataset.historyRename||b.dataset.historyDate;const s=db.shows.find(x=>x.id===id);if(!s)return;if(b.dataset.historyOpen){db.current=id;render();renderHistory();renderLibrary();switchTab('control')}else if(b.dataset.historyRename){const name=await studioDialog('Show title:',s.name);if(name?.trim()){s.name=name.trim();render();renderHistory();renderLibrary()}}else if(b.dataset.historyDate){const date=await studioDialog('Show date (YYYY-MM-DD), or leave blank:',s.date||'');if(date===null)return;if(date.trim()&&!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())){studioNotice('Use YYYY-MM-DD, for example 2026-11-10.');return}s.date=date.trim();render();renderHistory()}});
$('historyNew').onclick=()=>$('newShow').click();
function libraryEntries(){const map=new Map();for(const a of db.archive||[]){if(!a.url)continue;map.set(a.url+'|'+(a.type==='youtube'?JSON.stringify(a.segments||[]):''),{...a,shows:[],clip:{url:a.url,type:a.type,title:a.title,...(a.type==='youtube'?{segments:structuredClone(a.segments||[])}:{})}})}for(const sh of db.shows)for(const c of sh.clips){if(!c.url)continue;const key=c.url+'|'+(c.type==='youtube'?JSON.stringify(c.segments||[]):'');let item=map.get(key);if(!item){item={url:c.url,type:c.type,title:c.title,shows:[],clip:c};map.set(key,item)}if(c.type==='youtube'&&Array.isArray(c.segments)&&c.segments.length){item.clip={...c,segments:structuredClone(c.segments)}}if(!item.shows.some(x=>x.id===sh.id))item.shows.push({id:sh.id,name:sh.name})}return [...map.values()].sort((a,b)=>a.title.localeCompare(b.title))}
function renderLibrary(){const entries=libraryEntries();const term=$('librarySearch').value.trim().toLowerCase();const filtered=entries.filter(x=>[x.title,x.url,x.type,...x.shows.map(s=>s.name)].some(v=>String(v).toLowerCase().includes(term)));$('libraryCount').textContent=`${filtered.length} of ${entries.length} archived links`;$('libraryList').innerHTML=filtered.map((x,i)=>`<div class="record"><div class="recordText"><b>${escapeHtml(x.title)}</b><a href="${escapeHtml(x.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.url)}</a><small>${escapeHtml(x.type.toUpperCase())} · ${x.shows.length?'In: '+escapeHtml(x.shows.map(s=>s.name).join(', ')):'Archived (not in a show)'}</small></div><div class="recordActions"><button class="primary" data-library-add="${i}">+ Add to current show</button><button class="danger" data-library-remove="${i}" title="Remove from archive">Remove</button></div></div>`).join('')||'<div class="emptyState">No matching links.</div>';window.__filteredLibrary=filtered}
$('librarySearch').addEventListener('input',renderLibrary);$('libraryList').addEventListener('click',async e=>{const b=e.target.closest('[data-library-add],[data-library-remove]');if(!b)return;const entry=window.__filteredLibrary?.[Number(b.dataset.libraryAdd??b.dataset.libraryRemove)];if(!entry)return;if(b.dataset.libraryRemove!==undefined){if(entry.shows.length){studioNotice('This link is still used by a show. Remove it from all shows before deleting it from the archive.');return}if(await studioDialog(`Permanently remove archived link “${entry.title}”?`,'', 'confirm')){db.archive=db.archive.filter(x=>!(x.url===entry.url&&(x.type==='youtube'?JSON.stringify(x.segments||[]):'')===(entry.type==='youtube'?JSON.stringify(entry.clip.segments||[]):'')));save();renderLibrary()}return;}const c={...entry.clip,id:crypto.randomUUID()};insertClip(c);render();renderHistory();renderLibrary()});
// Refresh the history and library whenever the clip queue or show changes.
const originalRender=render;render=function(){originalRender();renderHistory();renderLibrary()};
renderHistory();renderLibrary();

// v6: portable JSON backups, validated restoration, independent link archive.
$('exportBackup').onclick=()=>{archiveAll();save();const data={format:'redoubt-studio-backup',version:6,exportedAt:new Date().toISOString(),data:db};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`redoubt-studio-backup-${new Date().toISOString().slice(0,10)}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('importBackup').onclick=()=>$('backupFile').click();
$('backupFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>10*1024*1024)throw Error('Backup exceeds 10 MB');const parsed=JSON.parse(await file.text());if(parsed.format!=='redoubt-studio-backup'||!parsed.data||!Array.isArray(parsed.data.shows)||!Array.isArray(parsed.data.archive))throw Error('Not a compatible Re:doubt backup');const restored=parsed.data;if(restored.shows.length>1000||restored.archive.length>100000)throw Error('Backup is too large');for(const sh of restored.shows){if(typeof sh.id!=='string'||typeof sh.name!=='string'||!Array.isArray(sh.clips))throw Error('Invalid show data');for(const c of sh.clips){if(typeof c.id!=='string'||typeof c.title!=='string'||typeof c.type!=='string'||(c.url!==undefined&&typeof c.url!=='string'))throw Error('Invalid clip data')}}for(const a of restored.archive){if(typeof a.url!=='string'||typeof a.title!=='string'||typeof a.type!=='string')throw Error('Invalid archive data')}if(!restored.shows.length)throw Error('Backup has no shows');if(!await studioDialog('Restore this backup? This will REPLACE all shows and archived links currently saved in this browser. Export a backup first if you want to keep them.','', 'confirm'))return;db=restored;if(!db.shows.some(sh=>sh.id===db.current))db.current=db.shows[0].id;save();render();studioNotice('Backup restored successfully.')}catch(err){studioNotice('Could not import backup: '+err.message)}finally{e.target.value=''}};

// Cloud bridge: cloud-sync.js invokes this after the user explicitly chooses cloud data.
window.redoubtCloudApply=function(snapshot){
  if(!snapshot||!Array.isArray(snapshot.shows)||!snapshot.shows.length||!Array.isArray(snapshot.archive))throw Error('Invalid cloud data');
  db=structuredClone(snapshot);
  if(!db.shows.some(s=>s.id===db.current))db.current=db.shows[0].id;
  window.redoubtCloud?.suspend(true);
  try{render();renderHistory();renderLibrary()}finally{window.redoubtCloud?.suspend(false)}
};
window.redoubtCloudSnapshot=()=>{archiveAll();return structuredClone(db)};

// v9 article presentation controls; persisted with each show and synchronized to stage.
function refreshArticleControls(){const c=show().clips.find(x=>x.id===show().cued);const el=document.getElementById('articleControls');if(!el)return;el.hidden=!(c&&c.type==='article');document.getElementById('articleMode').value=show().articleMode||'reader'}
const v9Render=render;render=function(){v9Render();refreshArticleControls()};
document.getElementById('articleMode').addEventListener('change',e=>{show().articleMode=e.target.value;render()});
refreshArticleControls();

// Private per-clip notes: control room only. Never add these fields to stage markup.
let privateNotesSaveTimer;
function refreshPrivateNotes() {
  const clip = show().clips.find(c => c.id === show().cued);
  const field = $('privateNotesText');
  $('privateNotesClip').textContent = clip ? clip.title : 'Select a clip to view its notes.';
  field.disabled = !clip;
  field.value = clip ? (clip.privateNotes || '') : '';
  $('privateNotesStatus').textContent = clip ? 'Notes are saved automatically with this clip.' : 'Select a clip to start writing.';
}
const renderBeforePrivateNotes = render;
render = function() { renderBeforePrivateNotes(); refreshPrivateNotes(); };
$('privateNotesText').addEventListener('input', e => {
  const s = show();
  const clip = s.clips.find(c => c.id === s.cued);
  if (!clip) return;
  clip.privateNotes = e.target.value;
  $('privateNotesStatus').textContent = 'Saving…';
  clearTimeout(privateNotesSaveTimer);
  privateNotesSaveTimer = setTimeout(() => {
    save();
    $('privateNotesStatus').textContent = 'Saved automatically';
  }, 450);
});
refreshPrivateNotes();

// Slide editor and image assets (stored in existing show data; no external upload service).
function slideMarkup(c){const blocks=c.blocks||[{id:'legacy',kind:'text',text:c.text||'',x:12,y:35,w:76,h:30,font:38,color:'#ffffff'}];return `<div class="slideOutput">${blocks.map(b=>`<div class="slideOutputBlock" style="left:${Number(b.x)||0}%;top:${Number(b.y)||0}%;width:${Number(b.w)||30}%;height:${Number(b.h)||20}%;${b.kind==='image'?'':'font-size:'+(Math.max(8,Number(b.font)||38)/12.8)+'cqw;color:'+escapeHtml(b.color||'#ffffff')+';'}">${b.kind==='image'?`<img src="${escapeHtml(b.src)}" alt="">`:`<div class="richOutput">${b.html?cleanRich(b.html):escapeHtml(b.text||'')}</div>`}</div>`).join('')}</div>`}
let editingSlide=null,selectedBlock=null,slideBlocks=[];const slideCanvas=$('slideCanvas');
function freshBlock(){const n=slideBlocks.length;return {id:crypto.randomUUID(),kind:'text',text:'',x:20,y:Math.min(75,22+n*17),w:60,h:16,font:n?28:42,color:'#ffffff'}}
function openSlideEditor(c){editingSlide=c||null;slideBlocks=structuredClone(c?.blocks|| (c?.type==='notes'?[{...freshBlock(),text:c.text||''}]:[]));if(!slideBlocks.length)slideBlocks=[freshBlock()];$('slideTitle').value=c?.title||'';$('slideTitle').dataset.manual=String(!!c && (c.captionManual??(c.title!==(c.blocks?.find(b=>b.kind==='text')?.text||'Display Text'))));autoCaption();selectedBlock=slideBlocks[0].id;drawSlide();$('slideDialog').showModal()}
function drawSlide(){slideCanvas.querySelectorAll('.slideBox').forEach(e=>e.remove());for(const b of slideBlocks){const box=document.createElement('div');box.className='slideBox'+(selectedBlock===b.id?' selected':'');box.dataset.id=b.id;Object.assign(box.style,{left:b.x+'%',top:b.y+'%',width:b.w+'%',height:b.h+'%'});if(b.kind==='image'){const im=document.createElement('img');im.src=b.src;im.draggable=false;box.append(im)}else{const area=document.createElement('div');area.contentEditable='true';area.className='richSlideText';area.dataset.placeholder='Enter Text Here';area.innerHTML=b.html?cleanRich(b.html):escapeHtml(b.text||'');area.spellcheck=true;area.style.fontSize=(b.font||38)/12.8+'cqw';area.style.color=b.color||'#fff';area.addEventListener('input',()=>{b.text=area.innerText;b.html=cleanRich(area.innerHTML);growBox(b,box,area);autoCaption()});box.append(area)}const grip=document.createElement('div');grip.className='slideGrip';grip.textContent='⠿ Drag';box.append(grip);slideCanvas.append(box);addResize(b,box);box.addEventListener('pointerdown',()=>{selectedBlock=b.id;$('slideFont').value=b.font||38;$('slideColor').value=b.color||'#ffffff';slideCanvas.querySelectorAll('.slideBox').forEach(e=>e.classList.toggle('selected',e===box))});grip.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();selectedBlock=b.id;const r=slideCanvas.getBoundingClientRect(),startX=e.clientX,startY=e.clientY,ox=b.x,oy=b.y;grip.setPointerCapture(e.pointerId);grip.onpointermove=ev=>{let x=Math.max(0,Math.min(100-b.w,ox+(ev.clientX-startX)/r.width*100)),y=Math.max(0,Math.min(100-b.h,oy+(ev.clientY-startY)/r.height*100));const targetsX=[50-b.w/2,...slideBlocks.filter(v=>v.id!==b.id).flatMap(v=>[v.x,v.x+v.w/2-b.w/2,v.x+v.w-b.w])],targetsY=[50-b.h/2,...slideBlocks.filter(v=>v.id!==b.id).flatMap(v=>[v.y,v.y+v.h/2-b.h/2,v.y+v.h-b.h])];const sx=targetsX.find(v=>Math.abs(x-v)<1.4),sy=targetsY.find(v=>Math.abs(y-v)<1.4);if(sx!==undefined)x=sx;if(sy!==undefined)y=sy;b.x=x;b.y=y;box.style.left=x+'%';box.style.top=y+'%';$('slideGuideV').hidden=sx===undefined;$('slideGuideH').hidden=sy===undefined;if(sx!==undefined)$('slideGuideV').style.left=(x+b.w/2)+'%';if(sy!==undefined)$('slideGuideH').style.top=(y+b.h/2)+'%'};grip.onpointerup=()=>{grip.onpointermove=null;$('slideGuideV').hidden=true;$('slideGuideH').hidden=true;drawSlide()}})}}
$('addSlideText').onclick=()=>{const b=freshBlock();slideBlocks.push(b);selectedBlock=b.id;drawSlide()};$('deleteSlideBlock').onclick=()=>{slideBlocks=slideBlocks.filter(b=>b.id!==selectedBlock);selectedBlock=slideBlocks[0]?.id;drawSlide()};$('centerSlide').onclick=()=>{slideBlocks.forEach((b,i)=>{b.x=(100-b.w)/2;b.y=Math.min(90-b.h,18+i*18)});drawSlide()};$('slideFont').onchange=e=>{const b=slideBlocks.find(b=>b.id===selectedBlock);if(b&&b.kind==='text'){b.font=Math.max(12,Math.min(140,+e.target.value));drawSlide()}};$('slideColor').oninput=e=>{const b=slideBlocks.find(b=>b.id===selectedBlock);if(b&&b.kind==='text'){b.color=e.target.value;drawSlide()}};
slideCanvas.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'||e.target.isContentEditable)return;const b=slideBlocks.find(b=>b.id===selectedBlock);if(!b||!e.key.startsWith('Arrow'))return;e.preventDefault();const n=e.shiftKey?1:.2;if(e.key==='ArrowLeft')b.x=Math.max(0,b.x-n);if(e.key==='ArrowRight')b.x=Math.min(100-b.w,b.x+n);if(e.key==='ArrowUp')b.y=Math.max(0,b.y-n);if(e.key==='ArrowDown')b.y=Math.min(100-b.h,b.y+n);drawSlide()});
function saveSlide(){autoCaption();const title=$('slideTitle').value.trim()||'Display Text',captionManual=$('slideTitle').dataset.manual==='true';if(editingSlide){Object.assign(editingSlide,{title,captionManual,type:'slide',blocks:slideBlocks});delete editingSlide.text}else{const c={id:crypto.randomUUID(),title,captionManual,type:'slide',blocks:slideBlocks};insertClip(c)}render();$('slideDialog').close()}$('saveSlide').onclick=saveSlide;$('closeSlide').onclick=saveSlide;
async function readImage(file){if(!file||!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Error('Please choose a JPG, PNG, WebP, or GIF image.');if(file.size>950000)throw Error('Image exceeds 950 KB. Please compress it before uploading; shows currently save in browser storage.');return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read image'));r.readAsDataURL(file)})}
$('addImage').onclick=()=>$('imageFile').click();$('imageFile').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;const imageData=await readImage(f),title=await studioDialog('Image title:',f.name.replace(/\.[^.]+$/,''));if(title===null)return;const c={id:crypto.randomUUID(),title:title.trim()||f.name,type:'image',imageData,fit:'fit'};insertClip(c);render()}catch(err){studioNotice(err.message)}finally{e.target.value=''}};
$('addSlideImage').onclick=()=>$('slideImageFile').click();$('slideImageFile').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;const src=await readImage(f),b={id:crypto.randomUUID(),kind:'image',src,x:25,y:25,w:50,h:50};slideBlocks.push(b);selectedBlock=b.id;drawSlide()}catch(err){studioNotice(err.message)}finally{e.target.value=''}};
$('copyShowLinks').onclick=()=>{const lines=show().clips.filter(c=>/^https?:\/\//.test(c.url||'')).map(linkReport);if(!lines.length){studioNotice('This show has no linked clips.');return}const output=lines.join('\n');navigator.clipboard.writeText(output).then(()=>studioNotice('Copied '+lines.length+' show links.')).catch(()=>studioDialog('Copy these show links:',output))};

// YouTube segment editor. Segments are optional and remain editable in the queue.
let editingYoutube=null;
const timeToSeconds=value=>{const v=String(value).trim();if(!/^\d+(?::[0-5]\d){0,2}(?:\.\d+)?$/.test(v))return NaN;return v.split(':').reduce((acc,n)=>acc*60+Number(n),0)};
const secondsToTime=n=>{n=Math.max(0,Math.round((n||0)*1000)/1000);const sec=(n%60).toFixed(3).replace(/\.?0+$/,'');return (Math.floor(n/3600)?Math.floor(n/3600)+':'+String(Math.floor(n%3600/60)).padStart(2,'0'):Math.floor(n/60))+':'+(Number(sec)<10?'0':'')+(sec||'0')};
function openYoutubeEditor(c){editingYoutube=c;const d=$('youtubeDialog');$('ytClipTitle').value=c.title;$('ytSource').textContent=c.url;$('ytSegments').innerHTML='';for(const seg of c.segments||[])appendYoutubeSegment(seg);$('ytAutoAdvance').checked=c.autoAdvance!==false;d.showModal();startEditorPreview()}
function appendYoutubeSegment(seg={start:0,end:null}){const row=document.createElement('div');row.className='ytSegment';row.innerHTML=`<div class="segmentHeader"><span class="ytDrag" draggable="true" title="Drag to reorder">⋮⋮</span><strong class="segmentNumber">Segment</strong><button type="button" class="ytRemove" title="Remove segment">×</button></div><div class="segmentTimes"><div><label>Start<input class="ytStart" aria-label="Segment start" value="${escapeHtml(secondsToTime(seg.start))}"></label><button type="button" class="ytCaptureStart">Set Start</button></div><div><label>End (optional)<input class="ytEnd" placeholder="Optional" aria-label="Segment end" value="${escapeHtml(seg.end==null?'':secondsToTime(seg.end))}"></label><button type="button" class="ytCaptureEnd">Set End</button></div></div><div class="segmentPreviews"><button type="button" data-preview="start">Preview Start</button><button type="button" data-preview="end">Preview End</button><button type="button" data-preview="segment">Preview Segment</button></div><label class="segmentNoteLabel">Private segment annotations<textarea class="segmentNote" placeholder="Discussion points and observations…" spellcheck="true">${escapeHtml(seg.note||'')}</textarea></label>`;$('ytSegments').append(row);resizeNote(row.querySelector('textarea'));updateSegmentCards()}
function resizeNote(el){el.style.height='auto';el.style.height=Math.max(80,el.scrollHeight+3)+'px'}
function updateSegmentCards(){
  const ready=editorControlsReady(),rows=[...$('ytSegments').children];
  $('ytPreviewSegment').disabled=!ready||!rows.length;
  rows.forEach((r,i)=>{
    r.querySelector('.segmentNumber').textContent='Segment '+(i+1);
    r.querySelectorAll('.ytCaptureStart,.ytCaptureEnd,[data-preview]').forEach(b=>b.disabled=!ready||(b.dataset.preview==='end'&&!r.querySelector('.ytEnd').value.trim()));
  });
}
$('ytSegments').addEventListener('input',e=>{if(e.target.matches('textarea'))resizeNote(e.target);updateSegmentCards()});new MutationObserver(updateSegmentCards).observe($('ytSegments'),{childList:true});
$('ytAddSegment').onclick=()=>appendYoutubeSegment();
$('ytSegments').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const row=b.closest('.ytSegment');if(b.classList.contains('ytRemove'))row.remove();else if(b.classList.contains('ytCaptureStart')||b.classList.contains('ytCaptureEnd')){const t=editorControlsReady()?ytEditorSession.player.getCurrentTime?.():NaN;if(!Number.isFinite(t)){editorStatus('Preview player is not ready yet. You can enter a timestamp manually.',true);return}row.querySelector(b.classList.contains('ytCaptureStart')?'.ytStart':'.ytEnd').value=secondsToTime(t);updateSegmentCards()}};
let ytDragged=null;$('ytSegments').addEventListener('dragstart',e=>{ytDragged=e.target.closest('.ytSegment');if(ytDragged)e.dataTransfer.effectAllowed='move'});$('ytSegments').addEventListener('dragover',e=>{if(e.target.closest('.ytSegment'))e.preventDefault()});$('ytSegments').addEventListener('drop',e=>{e.preventDefault();const target=e.target.closest('.ytSegment');if(target&&ytDragged&&target!==ytDragged){const r=target.getBoundingClientRect();target.parentNode.insertBefore(ytDragged,e.clientY<r.top+r.height/2?target:target.nextSibling)}ytDragged=null});
$('ytSave').onclick=async ()=>{if(!editingYoutube)return;const segments=[];for(const row of $('ytSegments').children){const start=timeToSeconds(row.querySelector('.ytStart').value),end=optionalEnd(row);if(!Number.isFinite(start)||(end!==null&&(!Number.isFinite(end)||end<=start))){studioNotice('Each segment needs a valid start and a later end (MM:SS or HH:MM:SS).');return}segments.push({start,end,note:row.querySelector('.segmentNote').value})}editingYoutube.title=$('ytClipTitle').value.trim()||editingYoutube.title;editingYoutube.segments=segments;editingYoutube.autoAdvance=$('ytAutoAdvance').checked;$('youtubeDialog').close();render()};
$('ytCancel').onclick=()=>$('youtubeDialog').close();
// The editor has its own player/session. Never send preview commands to Live Stage.
let ytEditorSession=null, ytApiScript=null;
const ytApiAvailable=()=>typeof window.YT?.Player==='function'&&window.YT.loaded!==0;
function requestYtApi(retry=false){
  if(ytApiAvailable())return;
  if(ytApiScript&&!retry)return;
  if(ytApiScript)ytApiScript.remove();
  ytApiScript=document.createElement('script');
  ytApiScript.src='https://www.youtube.com/iframe_api';
  ytApiScript.async=true;
  const script=ytApiScript;
  script.onerror=()=>{
    if(ytApiScript!==script)return;
    script.remove();ytApiScript=null;
    const session=ytEditorSession;
    if(session&&!session.player)editorFailure(session,'YouTube controls could not load. Try Reload Preview or check your browser’s content-blocking settings.');
  };
  document.head.append(ytApiScript);
}
function editorSessionActive(s){return ytEditorSession===s&&$('youtubeDialog').open}
function editorStatus(text,error=false){$('ytPreviewStatus').textContent=text;$('ytPreviewStatus').classList.toggle('error',error)}
function editorControlsReady(){return !!(ytEditorSession?.ready&&editorSessionActive(ytEditorSession))}
function stopEditorSequence(s){if(!s)return;clearInterval(s.playTimer);s.playTimer=null;s.sequence=null}
function clearEditorSession(){
  const s=ytEditorSession;ytEditorSession=null;
  if(s){
    clearInterval(s.apiTimer);clearTimeout(s.readyTimer);stopEditorSequence(s);
    try{s.player?.destroy()}catch{}
  }
  $('ytPreviewHolder').replaceChildren();
  updateSegmentCards();
}
function editorFailure(s,message){
  if(!editorSessionActive(s))return;
  clearInterval(s.apiTimer);clearTimeout(s.readyTimer);stopEditorSequence(s);
  s.ready=false;updateSegmentCards();
  editorStatus(message,true);
}
function startEditorPreview(retry=false){
  clearEditorSession();
  if(!editingYoutube||!$('youtubeDialog').open)return;
  const id=youtubeId(editingYoutube.url);
  if(!/^[\w-]{11}$/.test(id||'')){
    $('ytOpenOriginal').hidden=true;
    editorStatus('This link does not contain a supported YouTube video ID.',true);return;
  }
  const s={ready:false,player:null,apiTimer:null,readyTimer:null,playTimer:null,sequence:null};
  ytEditorSession=s;
  $('ytOpenOriginal').href='https://www.youtube.com/watch?v='+encodeURIComponent(id);
  $('ytOpenOriginal').hidden=false;
  editorStatus('Loading video preview…');
  // Use the same privacy-enhanced embed as the normal Control Room preview.
  // A real iframe remains usable even if the separate API script is blocked.
  const frame=document.createElement('iframe');
  const url=new URL('https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id));
  url.searchParams.set('enablejsapi','1');
  url.searchParams.set('playsinline','1');
  url.searchParams.set('rel','0');
  if(/^https?:$/.test(location.protocol))url.searchParams.set('origin',location.origin);
  frame.id='ytPreview';frame.title='Private YouTube video preview';
  frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src=url.href;
  $('ytPreviewHolder').append(frame);
  requestYtApi(retry&&!ytApiAvailable());
  const connect=()=>{
    if(!editorSessionActive(s)||s.player||!ytApiAvailable())return;
    clearInterval(s.apiTimer);
    try{
      s.player=new YT.Player(frame,{
        events:{
          onReady:e=>{
            if(!editorSessionActive(s))return;
            clearTimeout(s.readyTimer);
            s.player=e.target;s.ready=true;updateSegmentCards();
            editorStatus('Preview ready · Use the player or the segment controls.');
          },
          onError:e=>{
            const messages={2:'Invalid YouTube video link.',5:'YouTube could not play this video.',100:'This video is unavailable or private.',101:'The video owner does not allow embedding.',150:'The video owner does not allow embedding.',153:'YouTube could not identify this website. Check browser privacy settings and reload.'};
            editorFailure(s,(messages[e.data]||'YouTube returned a playback error.')+' (Error '+e.data+')');
          },
          onAutoplayBlocked:()=>{
            if(editorSessionActive(s)&&s.ready)editorStatus('Click Play inside the video to start the preview.');
          },
          onStateChange:e=>{
            if(!editorSessionActive(s)||!s.ready)return;
            if(e.data===0&&s.sequence?.started)advanceEditorSequence(s);
          }
        }
      });
    }catch{editorFailure(s,'The video is embedded, but its timestamp controls could not connect. Try Reload Preview.')}
  };
  s.apiTimer=setInterval(connect,100);
  s.readyTimer=setTimeout(()=>{
    if(!s.ready)editorFailure(s,'Preview controls timed out. Try Reload Preview, check content blocking, or open the original video.');
  },15000);
  connect();
}
function advanceEditorSequence(s){
  const q=s.sequence;
  if(!q||!editorSessionActive(s))return;
  if(++q.index>=q.segments.length){
    try{s.player.pauseVideo()}catch{}
    stopEditorSequence(s);editorStatus('Preview complete.');return;
  }
  seekEditorSegment(s,q.segments[q.index].start);
}
function seekEditorSegment(s,start){
  const q=s.sequence;
  if(q){q.started=false;q.seekAt=Date.now();q.target=start}
  try{s.player.seekTo(start,true);s.player.playVideo()}catch{editorFailure(s,'The preview could not seek. Try Reload Preview.')}
}
function previewEditorSegments(mode,segments){
  const s=ytEditorSession;
  if(!editorControlsReady()){editorStatus('Wait for the preview to connect, or use Reload Preview.',true);return}
  stopEditorSequence(s);
  const first=segments[0];
  if(mode==='start'){
    editorStatus('Previewing start.');seekEditorSegment(s,first.start);return;
  }
  s.sequence={segments,index:0,started:false,seekAt:0,target:0};
  editorStatus(mode==='all'?'Previewing all segments.':mode==='end'?'Previewing end.':'Previewing segment.');
  seekEditorSegment(s,mode==='end'?Math.max(first.start,first.end-5):first.start);
  if(!s.sequence)return;
  s.playTimer=setInterval(()=>{
    if(!editorSessionActive(s)||!s.sequence){stopEditorSequence(s);return}
    const q=s.sequence,seg=q.segments[q.index];
    const t=s.player.getCurrentTime?.(),state=s.player.getPlayerState?.();
    if(!Number.isFinite(t))return;
    // Wait until the seek lands rather than immediately using the prior segment's timestamp.
    if(!q.started){
      if(state===1&&Math.abs(t-q.target)<=2)q.started=true;
      else if(Date.now()-q.seekAt>10000&&state===1){
        try{s.player.pauseVideo()}catch{}
        stopEditorSequence(s);editorStatus('Could not confirm the requested timestamp. Try the preview again.',true);
      }
      return;
    }
    if(state===0||(state===1&&seg.end!==null&&t>=seg.end))advanceEditorSequence(s);
  },50);
}
$('ytReloadPreview').onclick=()=>startEditorPreview(true);
$('youtubeDialog').addEventListener('close',()=>{if(!$('youtubeDialog').open){clearEditorSession();editingYoutube=null}});
$('youtubeDialog').addEventListener('click',e=>{
  const b=e.target.closest('button'),mode=b?.dataset.preview||(b?.id==='ytPreviewSegment'?'all':null);
  if(!mode||b.disabled)return;
  const rows=mode==='all'?[...$('ytSegments').children]:[b.closest('.ytSegment')];
  const segments=rows.map(row=>({start:timeToSeconds(row.querySelector('.ytStart').value),end:optionalEnd(row)}));
  if(!segments.length||segments.some(x=>!Number.isFinite(x.start)||(mode!=='start'&&x.end!==null&&(!Number.isFinite(x.end)||x.end<=x.start)))){
    editorStatus('Enter valid timestamps first.',true);return;
  }
  if(mode==='end'&&segments[0].end===null){editorStatus('No end timestamp set.',true);return}
  previewEditorSegments(mode,segments);
});
// Load without blocking the rest of the Control Room, including annotation previews.
requestYtApi();


// Enable spelling suggestions in editable names, notes and text fields.
document.querySelectorAll('input:not([type=url]):not([type=date]):not([type=number]):not([type=color]):not([type=file]):not([type=password]),textarea,[contenteditable=true]').forEach(el=>{el.spellcheck=true});

function autoCaption(){const f=$('slideTitle');if(f.dataset.manual!=='true')f.value=slideBlocks.find(b=>b.kind==='text')?.text.trim()||''}
$('slideTitle').addEventListener('input',()=>{$('slideTitle').dataset.manual=String(!!$('slideTitle').value.trim());if(!$('slideTitle').value.trim())$('slideTitle').placeholder='Display Text (automatic)'});
function growBox(b,box,area){const h=slideCanvas.clientHeight;if(!h)return;const need=area.scrollHeight/h*100;if(need>b.h){b.h=Math.min(100-b.y,need+1);box.style.height=b.h+'%'}area.title=area.scrollHeight>area.clientHeight?'Text exceeds slide space':''}
function addResize(b,box){const handle=document.createElement('span');handle.className='resizeGrip';handle.title='Drag to resize; hold Shift to unlock image proportions';box.append(handle);handle.onpointerdown=e=>{e.preventDefault();e.stopPropagation();handle.setPointerCapture(e.pointerId);const r=slideCanvas.getBoundingClientRect(),w=b.w,h=b.h,x=e.clientX,y=e.clientY;handle.onpointermove=ev=>{b.w=Math.max(5,Math.min(100-b.x,w+(ev.clientX-x)/r.width*100));b.h=Math.max(5,Math.min(100-b.y,b.kind==='image'&&!ev.shiftKey?h*b.w/w:h+(ev.clientY-y)/r.height*100));if(b.kind==='image'&&!ev.shiftKey)b.w=b.h*w/h;box.style.width=b.w+'%';box.style.height=b.h+'%'};handle.onpointerup=()=>{handle.onpointermove=null;const area=box.querySelector('.richSlideText');if(area)growBox(b,box,area)}}}
function linkReport(c){const seg=c.segments||[];return c.title+': '+c.url+seg.map((v,i)=>'\n  Segment '+(i+1)+': '+secondsToTime(v.start)+' – '+(v.end==null?'Open ended':secondsToTime(v.end))+' | '+c.url+(c.url.includes('?')?'&':'?')+'t='+Math.floor(v.start)+'s').join('')+(seg.length&&seg.every(v=>v.end!=null)?'\n  Total: '+secondsToTime(seg.reduce((a,v)=>a+v.end-v.start,0)):'')}
$('copyLibraryLinks').onclick=()=>navigator.clipboard.writeText(libraryEntries().map(x=>linkReport(x.clip)).join('\n\n')).then(()=>studioNotice('Library links copied')).catch(()=>studioNotice('Clipboard unavailable'));
function instagramMarkup(c){let u;try{u=new URL(c.url);if(!/(^|\.)instagram\.com$/.test(u.hostname)||!/^\/(p|reel|tv)\/[\w-]+/.test(u.pathname))throw Error();const path=u.pathname.match(/^\/(p|reel|tv)\/[\w-]+/)[0];return `<div class="instagramShell"><iframe src="https://www.instagram.com${path}/embed/" allow="autoplay; encrypted-media" allowfullscreen></iframe><a href="${escapeHtml(u.href)}" target="_blank" rel="noopener">Open original Instagram post</a></div>`}catch{return '<p>Invalid Instagram post URL</p>'}}
const monitor=$('dualMonitor'),pip=$('pipMonitor');let swappedMonitor=localStorage.getItem('rd-monitor-swap')==='true';pip.checked=localStorage.getItem('rd-monitor-pip')!=='false';function monitorLayout(){monitor.classList.toggle('swapped',swappedMonitor);monitor.classList.toggle('single',!pip.checked);$('swapMonitor').disabled=!pip.checked;localStorage.setItem('rd-monitor-swap',String(swappedMonitor));localStorage.setItem('rd-monitor-pip',String(pip.checked))}pip.onchange=monitorLayout;$('swapMonitor').onclick=()=>{swappedMonitor=!swappedMonitor;monitorLayout()};monitorLayout();
let lastSentCommand=null,lastTelemetryStamp=0;function stageCommand(action,value){const d={type:'stageCommand',action,value,clip:show().live||null,id:crypto.randomUUID(),stamp:Date.now()};lastSentCommand=d;$('playbackDiagnostics').textContent='Sent: '+action+' — awaiting Stage acknowledgement';bc?.postMessage(d);try{stageWindow?.postMessage(d,location.origin)}catch{}try{localStorage.setItem('redoubt-stage-command',JSON.stringify(d))}catch{}}
$('remoteControls').addEventListener('click',e=>{const b=e.target.closest('[data-command]');if(b)stageCommand(b.dataset.command,b.dataset.value)});$('remoteSeekGo').onclick=()=>{const t=timeToSeconds($('remoteSeek').value);if(Number.isFinite(t))stageCommand('seek',t);else studioNotice('Invalid timestamp')};$('remoteVolume').oninput=e=>stageCommand('volume',e.target.value);$('remoteZoom').oninput=e=>stageCommand('zoom',e.target.value);let lastPlaybackTelemetry=0;function refreshRemote(d){if(d?.type!=='stageTelemetry'||d.clip!==(show().live||null))return;if(d.stamp<lastTelemetryStamp)return;lastTelemetryStamp=d.stamp;lastPlaybackTelemetry=Date.now();stageSegment=d;const ack=d.ack;$('playbackDiagnostics').textContent='Connection: active | Player: '+(d.ready?'ready':'not ready')+' | Segment: '+(d.count?d.segment+1+' / '+d.count:'none')+' | Last sent: '+(lastSentCommand?.action||'none')+' | Acknowledgement: '+(ack?ack.action+' — '+ack.result+(lastSentCommand&&ack.id!==lastSentCommand.id?' (earlier command)':''):'none');if(d.ready&&document.activeElement!==$('remoteVolume')&&d.volume!=null)$('remoteVolume').value=d.volume;highlightAnnotations();const ready=d.ready===true;const toggle=$('remoteToggle');toggle.disabled=!ready;toggle.textContent=d.state===1?'Ⅱ Pause':'▶ Play';document.querySelector('[data-command="prev"]').disabled=!ready||d.segment<=0;document.querySelector('[data-command="next"]').disabled=!ready||d.segment>=d.count-1;$('remoteStatus').textContent=ready?secondsToTime(d.time)+' / '+secondsToTime(d.duration)+(d.state===1?' · Playing':d.state===3?' · Buffering':' · Paused'):'No active YouTube player';}bc?.addEventListener('message',e=>refreshRemote(e.data));window.addEventListener('message',e=>{if(e.origin===location.origin&&(e.source===stageWindow||e.data?.type==='stageTelemetry'&&e.data?.stage===true))refreshRemote(e.data)});window.addEventListener('storage',e=>{if(e.key==='redoubt-stage-telemetry'&&e.newValue)try{refreshRemote(JSON.parse(e.newValue))}catch{}});setInterval(()=>{if(Date.now()-lastPlaybackTelemetry>8000){$('remoteToggle').disabled=true;document.querySelector('[data-command="prev"]').disabled=true;document.querySelector('[data-command="next"]').disabled=true;$('playbackDiagnostics').textContent='Connection: waiting for Stage telemetry | Last sent: '+(lastSentCommand?.action||'none');$('remoteStatus').textContent='Waiting for Live Stage connection — open or refresh Stage'}},500);

function insertClip(c){const s=show(),i=s.clips.findIndex(x=>x.id===s.cued);s.clips.splice(i<0?s.clips.length:i+1,0,c);s.cued=c.id;}
function optionalEnd(row){const v=row.querySelector('.ytEnd').value.trim();return v?timeToSeconds(v):null}
function cleanRich(html){return window.rdCleanRich(html)}
$('richToolbar').addEventListener('mousedown',e=>{if(e.target.tagName==='BUTTON')e.preventDefault()});$('richToolbar').addEventListener('click',e=>{const cmd=e.target.dataset.rich;if(!cmd)return;const area=slideCanvas.querySelector('.selected .richSlideText');if(!area)return;area.focus();document.execCommand(cmd,false,e.target.dataset.arg||null);area.dispatchEvent(new Event('input'))});

// Shared rundown: note blocks have stable IDs; clip order remains canonical.
const outline=$('outlineDocument');let notesMode=false,outlineSignature='',outlineFocus=null,outlineDrag=null,stageSegment=null,privatePreviewPlayer=null,privatePreviewTimer=null;
function outlineBlocks(s){if(!Array.isArray(s.outlineBlocks)){s.outlineBlocks=[];if(s.showNotes)s.outlineBlocks.push({id:crypto.randomUUID(),html:escapeHtml(s.showNotes).replace(/\n/g,'<br>'),before:s.clips[0]?.id||null});}return s.outlineBlocks}
function noteButton(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b}
function addOutlineNote(before){const s=show(),n={id:crypto.randomUUID(),html:'',before};outlineBlocks(s).push(n);outlineSignature='';drawOutline();save();outline.querySelector(`[data-note-id="${n.id}"] .outlineText`)?.focus()}
function drawOutline(){if(!notesMode)return;const s=show(),blocks=outlineBlocks(s),sig=JSON.stringify([s.id,s.clips.map(c=>[c.id,c.title,c.type]),blocks.map(n=>[n.id,n.before])]);if(sig===outlineSignature){outline.querySelectorAll('.clip').forEach(r=>{r.classList.toggle('cued',r.dataset.id===s.cued);r.classList.toggle('live',r.dataset.id===s.live)});return}outlineSignature=sig;outline.replaceChildren();function gap(before){const target=document.createElement('div');target.className='outlineGap';target.dataset.before=before||'';target.append(noteButton('+ Add notes here',()=>addOutlineNote(before)));outline.append(target);for(const n of blocks.filter(n=>(s.clips.some(c=>c.id===n.before)?n.before:null)===before)){const box=document.createElement('div');box.className='outlineNote';box.dataset.noteId=n.id;const tools=document.createElement('div');tools.className='outlineNoteTools';const grip=document.createElement('span');grip.textContent='⋮⋮';grip.draggable=true;grip.className='handle';tools.append(grip,noteButton('Remove notes',async()=>{if(n.html&&!await studioDialog('Remove this note block?','','confirm'))return;s.outlineBlocks=s.outlineBlocks.filter(x=>x!==n);outlineSignature='';drawOutline();save()}));const ed=document.createElement('div');ed.className='outlineText';ed.contentEditable='true';ed.spellcheck=true;ed.dataset.placeholder='Write transition notes…';ed.innerHTML=cleanRich(n.html);ed.onfocus=()=>outlineFocus=ed;ed.oninput=()=>{n.html=cleanRich(ed.innerHTML);save()};ed.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))});box.append(tools,ed);outline.append(box)}}for(const c of s.clips){gap(c.id);const original=[...$('queue').children].find(r=>r.dataset.id===c.id);if(original)outline.append(original.cloneNode(true))}gap(null)}
function setNotesMode(on){notesMode=on;$('clipsWorkspace').hidden=on;$('notesWorkspace').hidden=!on;$('clipsMode').setAttribute('aria-pressed',String(!on));$('notesMode').setAttribute('aria-pressed',String(on));outlineSignature='';drawOutline()}
$('clipsMode').onclick=()=>setNotesMode(false);$('notesMode').onclick=()=>setNotesMode(true);$('notesAddText').onclick=()=>addOutlineNote(null);$('notesLibrary').onclick=()=>switchTab('library');$('notesNewLink').onclick=async()=>{const url=await studioDialog('Source URL','');if(!url)return;try{if(!/^https?:$/.test(new URL(url).protocol))throw Error()}catch{studioNotice('Invalid URL');return}const s=show(),existing=s.clips.find(c=>c.url===url);if(existing){cue(existing.id);return}const c={id:crypto.randomUUID(),url,title:url,type:classify(url)};insertClip(c);render();if(c.type==='youtube')openYoutubeEditor(c)};
outline.onclick=e=>{const r=e.target.closest('.clip');if(!r)return;const original=[...$('queue').children].find(x=>x.dataset.id===r.dataset.id);const b=e.target.closest('button');if(b){const attr=[...b.attributes].find(a=>['data-edit','data-remove','data-live-now'].includes(a.name));if(attr)original?.querySelector('['+attr.name+']')?.click()}else cue(r.dataset.id)};
const rundownMime='application/x-redoubt-rundown';
function rundownTarget(e){return e.target.closest('.outlineNote,.outlineGap,.clip')}
function clearDropMark(){outline.querySelectorAll('.rundownDrop').forEach(el=>el.classList.remove('rundownDrop'))}
outline.addEventListener('dragstart',e=>{const n=e.target.closest('.outlineNote'),c=e.target.closest('.clip');outlineDrag=n&&e.target.closest('.handle')?{note:n.dataset.noteId}:c?{clip:c.dataset.id}:null;if(outlineDrag){e.dataTransfer.setData(rundownMime,JSON.stringify(outlineDrag));e.dataTransfer.effectAllowed='move'}});
outline.addEventListener('dragover',e=>{if(!outlineDrag)return;e.preventDefault();e.dataTransfer.dropEffect='move';clearDropMark();rundownTarget(e)?.classList.add('rundownDrop')},true);
outline.addEventListener('drop',e=>{if(!outlineDrag)return;e.preventDefault();e.stopPropagation();const target=rundownTarget(e),drag=outlineDrag;outlineDrag=null;clearDropMark();if(!target)return;const s=show(),blocks=outlineBlocks(s),anchor=blocks.find(n=>n.id===target.dataset.noteId),before=anchor?anchor.before:target.dataset.before||target.dataset.id||null;if(drag.note){const n=blocks.find(x=>x.id===drag.note);if(!n||n===anchor)return;const below=anchor&&e.clientY>target.getBoundingClientRect().top+target.offsetHeight/2;blocks.splice(blocks.indexOf(n),1);n.before=before;const j=anchor?blocks.indexOf(anchor)+(below?1:0):blocks.findIndex(x=>x.before===before);blocks.splice(j<0?blocks.length:j,0,n)}else if(drag.clip!==before){const i=s.clips.findIndex(c=>c.id===drag.clip);if(i>=0){const c=s.clips.splice(i,1)[0],j=s.clips.findIndex(x=>x.id===before);s.clips.splice(j<0?s.clips.length:j,0,c)}}outlineSignature='';render()},true);
outline.addEventListener('dragend',()=>{outlineDrag=null;clearDropMark()});
$('outlineToolbar').onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};$('outlineToolbar').onclick=e=>{const b=e.target.closest('[data-format]');if(!b||!outlineFocus?.isConnected)return;outlineFocus.focus();document.execCommand(b.dataset.format,false,b.dataset.arg||null);outlineFocus.dispatchEvent(new Event('input'))};
// Pop-out is a live, read-only rundown with remote cue/take actions; editing stays in studio.
let rundownWindow=null;function updateRundownWindow(){if(!rundownWindow||rundownWindow.closed)return;const d=rundownWindow.document,root=d.getElementById('rundown');if(!root)return;const s=show();root.replaceChildren();const h=d.createElement('h1');h.textContent=s.name;root.append(h);function notes(before){for(const n of outlineBlocks(s).filter(n=>(s.clips.some(c=>c.id===n.before)?n.before:null)===before)){const el=d.createElement('div');el.innerHTML=cleanRich(n.html);root.append(el)}}for(const c of s.clips){notes(c.id);const row=d.createElement('section');row.textContent=c.title+' ';for(const [label,fn] of [['Cue',()=>cue(c.id)],['Take Live',()=>{cue(c.id);take()}]]){const b=d.createElement('button');b.textContent=label;b.onclick=fn;row.append(b)}root.append(row)}notes(null)}
$('notesPop').onclick=()=>{rundownWindow=window.open('','redoubt-rundown','width=850,height=850');if(!rundownWindow){studioNotice('Allow pop-ups to open the rundown');return}const d=rundownWindow.document;d.open();d.write('<!doctype html><title>Private Show Notes</title><style>body{background:#121a28;color:#eee;font:18px system-ui;padding:24px}section{background:#203958;padding:12px;margin:12px 0;border-radius:8px}button{margin:4px;padding:8px}div{overflow-wrap:anywhere}</style><p>Private rundown · edit in Control Room</p><main id="rundown"></main>');d.close();updateRundownWindow()};outline.addEventListener('input',updateRundownWindow);
function drawSegmentAnnotations(){const c=show().clips.find(x=>x.id===show().cued),root=$('segmentAnnotations');root.replaceChildren();if(!c?.segments?.length)return;const h=document.createElement('h3');h.textContent='Segment Annotations';root.append(h);c.segments.forEach((seg,i)=>{const card=document.createElement('div');card.className='annotationCard';card.dataset.index=i;const b=noteButton('Segment '+(i+1)+' · '+secondsToTime(seg.start)+' – '+(seg.end==null?'onwards':secondsToTime(seg.end)),()=>{if(show().live===c.id)stageCommand('segment',i);else previewPrivateSegment(c,i)});b.className='annotationTime';const t=document.createElement('textarea');t.value=seg.note||'';t.placeholder='Private segment notes…';t.spellcheck=true;t.oninput=()=>{seg.note=t.value;resizeNote(t);save()};card.append(b,t);root.append(card);resizeNote(t)});highlightAnnotations()}
function highlightAnnotations(){const c=show().clips.find(x=>x.id===show().cued);$('segmentAnnotations').querySelectorAll('.annotationCard').forEach(r=>r.classList.toggle('active',stageSegment?.clip===c?.id&&stageSegment?.segment===Number(r.dataset.index)&&show().live===c?.id))}
function previewPrivateSegment(c,i){const seg=c.segments[i],id=youtubeId(c.url);if(!id||!window.YT?.Player){studioNotice('YouTube preview is not ready');return}clearInterval(privatePreviewTimer);try{privatePreviewPlayer?.destroy()}catch{}const body=$('previewBody');body.replaceChildren();const mount=document.createElement('div');body.append(mount);privatePreviewPlayer=new YT.Player(mount,{videoId:id,playerVars:{autoplay:1,playsinline:1,rel:0},events:{onReady:e=>{e.target.seekTo(seg.start,true);e.target.playVideo();if(seg.end!=null)privatePreviewTimer=setInterval(()=>{if(e.target.getCurrentTime()>=seg.end){e.target.pauseVideo();clearInterval(privatePreviewTimer)}},80)}}})}
bc?.addEventListener('message',e=>{if(e.data?.type==='stageTelemetry'){stageSegment=e.data;highlightAnnotations()}});
const renderRundownBase=render;render=function(){clearInterval(privatePreviewTimer);try{privatePreviewPlayer?.destroy()}catch{}privatePreviewPlayer=null;renderRundownBase();drawOutline();drawSegmentAnnotations();updateRundownWindow()};drawSegmentAnnotations();
