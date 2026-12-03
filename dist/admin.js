import {localDate, contractStatus, monthDays, sortedEvents} from './admin-model.js';
const $ = selector => document.querySelector(selector);
const escape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state = {version:0,companies:[],events:[]};
let loaded = false;
let saving = false;
let selected = localDate();
let viewDate = new Date();
let pendingDelete = null;
const eventForm = $('#event-form');
const companyForm = $('#company-form');
const field = (form,name) => form.elements.namedItem(name);
const companyMode=()=>location.hash==='#short-companies'?'단기계약':'정기계약';
const isCompanyPage=()=>['#companies','#short-companies'].includes(location.hash);
const companyName = id => state.companies.find(c=>c.id===id)?.name || '업체 미지정';
const statusClass = status => ({'예정':'','진행 중':'progress','완료':'done','취소':'cancel','현재 계약':'done','계약 예정':'','종료':'cancel','중지':'progress'}[status]||'');
function message(text,error=false){const el=$('#message');el.textContent=text;el.classList.toggle('error',error);el.hidden=!text;}
function companyOptions(value='', all=false){return `<option value="">${all?'전체 업체':'업체 미지정'}</option>`+state.companies.map(c=>`<option value="${escape(c.id)}" ${c.id===value?'selected':''}>${escape(c.name)}</option>`).join('');}
function render(){
  const today=localDate();
  const month=today.slice(0,7);
  const active=state.companies.filter(c=>(c.contractType||'정기계약')==='정기계약'&&contractStatus(c,today)==='현재 계약');
  $('#stat-today').textContent=state.events.filter(e=>e.date===today&&e.status!=='취소').length;
  $('#stat-month').textContent=state.events.filter(e=>e.date.startsWith(month)&&['예정','진행 중'].includes(e.status)).length;
  $('#stat-active').textContent=active.length;
  $('#stat-total').textContent=state.companies.length;
  const filter=$('#calendar-company');const previous=filter.value;filter.innerHTML=companyOptions(previous,true);
  renderRoute();renderCalendar();
}
function renderRoute(){
  const companies=isCompanyPage();
  $('#calendar-view').hidden=companies;$('#companies-view').hidden=!companies;
  for(const id of ['nav-calendar','nav-companies','nav-short-companies'])$('#'+id).removeAttribute('aria-current');
  $(companies?(companyMode()==='단기계약'?'#nav-short-companies':'#nav-companies'):'#nav-calendar').setAttribute('aria-current','page');
  $('#page-title').textContent=companies?companyMode()+' 업체':'일정 관리';
  $('#company-list-title').textContent=companyMode()+' 업체 목록';
  $('#page-description').textContent=companies?'계약 상태와 관리 조건을 확인하고 업체별로 관리하세요.':'월간 달력에서 작업 일정을 확인하고 등록하세요.';
  $('#add-button').textContent=companies?'업체 등록':'일정 등록';
  $('#add-button').disabled=!loaded||saving;
  renderCompanies();
}
function filteredEvents(){return sortedEvents(state.events.filter(e=>(!$('#calendar-company').value||e.companyId===$('#calendar-company').value)&&(!$('#calendar-status').value||e.status===$('#calendar-status').value)));}
function renderCalendar(){
  const year=viewDate.getFullYear(),month=viewDate.getMonth();
  $('#month-title').textContent=`${year}년 ${month+1}월`;
  const events=filteredEvents();
  $('#calendar').innerHTML=monthDays(year,month).map(date=>{
    const key=localDate(date),items=events.filter(e=>e.date===key);
    return `<div class="day ${date.getMonth()!==month?'outside':''} ${key===selected?'selected':''}"><div class="day-top"><button class="day-number ${key===localDate()?'today':''}" data-day="${key}" aria-label="${key} 일정 보기" ${key===selected?'aria-pressed="true"':''}>${date.getDate()}</button><button class="day-add" data-add="${key}" aria-label="${key} 일정 등록">+</button></div>${items.slice(0,3).map(e=>`<button class="calendar-event status-${statusClass(e.status)}" data-event="${escape(e.id)}" title="${escape(e.title)}${e.companyId?` · ${escape(companyName(e.companyId))}`:''}">${escape(e.time||'시간 미정')} ${escape(e.title)}</button>`).join('')}${items.length>3?`<button class="more-events" data-day="${key}">+${items.length-3}개 더 보기</button>`:''}</div>`;
  }).join('');
  $('#day-title').textContent=new Date(`${selected}T12:00:00`).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
  const day=events.filter(e=>e.date===selected);
  $('#day-events').innerHTML=day.length?day.map(e=>`<article class="event-row"><span class="event-time">${escape(e.time||'시간 미정')}</span><div class="event-detail"><strong>${escape(e.title)}</strong><p>${e.companyId?`${escape(companyName(e.companyId))} · `:''}${escape(e.service)}${e.count?` · ${escape(e.count)}대`:''}${e.assignee?` · ${escape(e.assignee)}`:''}</p>${e.options?.length?`<p>${e.options.map(escape).join(' · ')}</p>`:''}${e.location?`<p>${escape(e.location)}</p>`:''}</div><span class="badge ${statusClass(e.status)}">${escape(e.status)}</span><button data-event="${escape(e.id)}">보기 / 수정</button></article>`).join(''):'<div class="empty"><strong>등록된 일정이 없습니다.</strong>이 날짜에 새 일정을 등록해 보세요.</div>';
}
function renderCompanies(){
  const query=$('#company-search').value.trim().toLowerCase(),status=$('#company-status').value;
  const scoped=state.companies.filter(c=>(c.contractType||'정기계약')===companyMode());
  const rows=scoped.filter(c=>(status==='전체'||contractStatus(c)===status)&&`${c.name} ${c.contact} ${c.phone}`.toLowerCase().includes(query)).sort((a,b)=>a.name.localeCompare(b.name,'ko'));
  $('#company-rows').innerHTML=rows.length?rows.map(c=>`<tr><td><strong>${escape(c.name)}</strong><small>${escape(c.contact||'담당자 미등록')}</small></td><td>${escape(c.phone||'—')}</td><td>${escape(c.start)}</td><td><span class="badge ${statusClass(contractStatus(c))}">${escape(contractStatus(c))}</span></td><td>${c.count?`${escape(c.count)}대`:'대수 미등록'}<small>${escape(c.service)} · ${escape(c.frequency||'주기 미등록')}</small>${c.options?.length?`<small>${c.options.map(escape).join(' · ')}</small>`:''}</td><td><button data-company="${escape(c.id)}">보기 / 수정</button></td></tr>`).join(''):'<tr><td colspan="6"><div class="empty"><strong>해당하는 업체가 없습니다.</strong>업체를 등록하거나 검색 조건을 바꿔 보세요.</div></td></tr>';
  $('#company-count').textContent=`${rows.length}개 업체 · ${companyMode()} 등록 ${scoped.length}개`;
}
function openEvent(id='',date=selected){
  if(!loaded||saving)return;
  const record=state.events.find(e=>e.id===id);
  eventForm.reset();eventForm.querySelector('.form-error').textContent='';
  field(eventForm,'date').value=date;
  if(record)for(const [key,value] of Object.entries(record)){if(key==='options')continue;const input=field(eventForm,key);if(input)input.value=value;}
  eventForm.querySelectorAll('input[name=options]').forEach(input=>input.checked=(record?.options||[]).includes(input.value));
  $('#event-dialog-title').textContent=record?'일정 수정':'일정 등록';$('#delete-event').hidden=!record;
  $('#event-dialog').showModal();field(eventForm,'title').focus();
}
function openCompany(id=''){
  if(!loaded||saving)return;
  const record=state.companies.find(c=>c.id===id);
  companyForm.reset();companyForm.querySelector('.form-error').textContent='';field(companyForm,'start').value=localDate();field(companyForm,'contractType').value=companyMode();
  field(companyForm,'name').placeholder=companyMode()+' 업체명';
  field(companyForm,'frequency').placeholder=companyMode()==='단기계약'?'예: 1회 / 주 2회':'예: 주 1회 / 매주 화요일';
  if(record)for(const [key,value] of Object.entries(record)){if(key==='options')continue;const input=field(companyForm,key);if(input)input.value=value;}
  companyForm.querySelectorAll('input[name=options]').forEach(input=>input.checked=(record?.options||[]).includes(input.value));
  $('#company-dialog-title').textContent=companyMode()+(record?' 업체 수정':' 업체 등록');$('#delete-company').hidden=!record;
  $('#company-dialog').showModal();field(companyForm,'name').focus();
}
async function fetchState(){
  const response=await fetch('/api/admin/state',{cache:'no-store'});
  if(!response.ok)throw new Error('관리자 데이터를 불러오지 못했습니다. 서버를 다시 실행한 후 새로고침해 주세요.');
  state=await response.json();loaded=true;render();
}
async function persist(next){
  if(saving)throw new Error('저장 중입니다. 잠시 후 다시 시도해 주세요.');
  saving=true;
  document.querySelectorAll('dialog button').forEach(b=>b.disabled=true);renderRoute();
  try{
    const response=await fetch('/api/admin/state',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
    const result=await response.json();
    if(response.status===409){await fetchState();throw new Error('다른 화면에서 변경된 정보가 있어 최신 데이터를 불러왔습니다. 창을 닫고 다시 열어 변경해 주세요.');}
    if(!response.ok)throw new Error(result.error||'저장하지 못했습니다. 다시 시도해 주세요.');
    state=result;render();message('저장되었습니다.');
  }finally{saving=false;document.querySelectorAll('dialog button').forEach(b=>b.disabled=false);renderRoute();}
}
function formValues(form){return Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,String(value).trim()]));}
async function saveForm(event,kind){
  event.preventDefault();const form=event.currentTarget;if(!form.reportValidity())return;
  const record=formValues(form),error=form.querySelector('.form-error');error.textContent='';
  if(kind==='events')record.companyId=state.events.find(item=>item.id===record.id)?.companyId||'';
  record.options=new FormData(form).getAll('options');
  record.id ||= crypto.randomUUID();
  const next=structuredClone(state);const index=next[kind].findIndex(item=>item.id===record.id);
  if(index>=0)next[kind][index]=record;else next[kind].push(record);
  try{await persist(next);form.closest('dialog').close();if(kind==='events'){selected=record.date;viewDate=new Date(`${record.date.slice(0,7)}-01T12:00:00`);renderCalendar();}}
  catch(cause){error.textContent=cause.message;}
}
function askDelete(kind,id){
  if(saving)return;
  if(kind==='companies'&&state.events.some(e=>e.companyId===id)){companyForm.querySelector('.form-error').textContent='이 업체와 연결된 일정이 있습니다. 계약을 종료 상태로 변경하거나 일정의 업체 연결을 먼저 해제해 주세요.';return;}
  pendingDelete={kind,id};$('#confirm-text').textContent=kind==='companies'?'업체 정보를 삭제합니다. 계속 보관하려면 계약 상태를 종료로 바꿔 주세요.':'이 일정을 삭제합니다. 작업을 취소한 기록을 남기려면 상태를 취소로 바꿔 주세요.';$('#confirm-dialog').showModal();
}
$('#add-button').addEventListener('click',()=>isCompanyPage()?openCompany():openEvent());
$('#add-day').addEventListener('click',()=>openEvent());
$('#previous-month').addEventListener('click',()=>{viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()-1,1);renderCalendar();});
$('#next-month').addEventListener('click',()=>{viewDate=new Date(viewDate.getFullYear(),viewDate.getMonth()+1,1);renderCalendar();});
$('#today-button').addEventListener('click',()=>{selected=localDate();viewDate=new Date();renderCalendar();});
for(const id of ['calendar-company','calendar-status'])$('#'+id).addEventListener('change',renderCalendar);
$('#company-search').addEventListener('input',renderCompanies);$('#company-status').addEventListener('change',renderCompanies);
window.addEventListener('hashchange',renderRoute);
document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-close')&&!saving)button.closest('dialog').close();
  if(button.dataset.day){selected=button.dataset.day;renderCalendar();}
  if(button.dataset.add)openEvent('',button.dataset.add);
  if(button.dataset.event)openEvent(button.dataset.event);
  if(button.dataset.company)openCompany(button.dataset.company);
});
eventForm.addEventListener('submit',event=>saveForm(event,'events'));companyForm.addEventListener('submit',event=>saveForm(event,'companies'));
$('#delete-event').addEventListener('click',()=>askDelete('events',field(eventForm,'id').value));
$('#delete-company').addEventListener('click',()=>askDelete('companies',field(companyForm,'id').value));
$('#cancel-delete').addEventListener('click',()=>{$('#confirm-dialog').close();pendingDelete=null;});
$('#confirm-delete').addEventListener('click',async()=>{
  if(!pendingDelete)return;const {kind,id}=pendingDelete;const next=structuredClone(state);next[kind]=next[kind].filter(item=>item.id!==id);
  try{await persist(next);document.querySelectorAll('dialog[open]').forEach(d=>d.close());pendingDelete=null;}
  catch(error){$('#confirm-dialog').close();message(error.message,true);}
});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('cancel',event=>{if(saving)event.preventDefault();}));
render();fetchState().catch(error=>message(error.message,true));
