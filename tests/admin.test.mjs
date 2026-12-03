import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createStore,validateState} from '../admin-store.mjs';
import {contractStatus,monthDays,localDate,sortedEvents} from '../dist/admin-model.js';
const company={id:'company-1',name:'테스트 운수',start:'2026-12-01',end:'2026-12-31',status:'계약 중',service:'실외 세차'};
const event={id:'event-1',title:'정기 세차',date:'2026-12-03',time:'09:00',companyId:company.id,status:'예정',service:'실외 세차'};
test('contract status uses start date and manual status without expiry',()=>{
  assert.equal(contractStatus(company,'2026-12-01'),'현재 계약');
  assert.equal(contractStatus(company,'2026-12-31'),'현재 계약');
  assert.equal(contractStatus(company,'2027-01-01'),'현재 계약');
  assert.equal(contractStatus({...company,status:'종료'},'2026-12-03'),'종료');
  assert.equal(contractStatus(company,'2026-11-30'),'계약 예정');
  assert.equal(contractStatus({...company,status:'중지'},'2026-12-03'),'중지');
  assert.equal(contractStatus({...company,end:''},'2027-01-01'),'현재 계약');
});
test('calendar crosses year boundaries and includes leap day',()=>{
  const december=monthDays(2026,11).map(d=>localDate(d));
  assert.equal(december[0],'2026-11-29');assert.ok(december.includes('2027-01-02'));
  assert.ok(monthDays(2028,1).map(d=>localDate(d)).includes('2028-02-29'));
  assert.equal(december.length%7,0);
  assert.deepEqual(sortedEvents([{...event,id:'b',time:''},event]).map(e=>e.id),['event-1','b']);
});
test('validation rejects invalid dates, counts, references and periods',()=>{
  const valid={version:0,companies:[company],events:[event]};
  assert.equal(validateState(valid).events[0].title,'정기 세차');
  for(const patch of [{date:'2026-02-30'},{time:'25:00'},{count:'1.5'},{companyId:'missing'}])assert.throws(()=>validateState({...valid,events:[{...event,...patch}]}));
  const normalized=validateState(valid);
  assert.equal(normalized.companies[0].service,'간단세차');
  assert.equal('end' in normalized.companies[0],false);
  assert.throws(()=>validateState({...valid,companies:[{...company,start:'2026-02-30'}]}));
  assert.throws(()=>validateState({...valid,companies:[]}));
});
test('storage persists across instances and rejects stale concurrent updates',async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'bus-admin-test-'));
  try{
    const filename=path.join(directory,'admin.json');const store=createStore(filename);
    assert.deepEqual(await store.read(),{version:0,companies:[],events:[]});
    const saved=await store.save({version:0,companies:[company],events:[event]});
    assert.equal(saved.version,1);assert.equal((await createStore(filename).read()).events.length,1);
    const attempts=await Promise.allSettled([store.save({...saved,events:[]}),store.save(saved)]);
    assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);
    assert.equal(attempts.find(x=>x.status==='rejected').reason.status,409);
    assert.equal(JSON.parse(await readFile(filename,'utf8')).version,2);
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('company options allow multiple selections, empty selection and persist after editing',async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'bus-admin-options-'));
  try{
    const store=createStore(path.join(directory,'admin.json'));
    const options=['유리 - 유막 제거 후 코팅','차체 - 유리막코팅','차체 - 왁스','차체 - 물왁스'];
    const saved=await store.save({version:0,companies:[{...company,options}],events:[]});
    assert.deepEqual((await store.read()).companies[0].options,options);
    saved.companies[0].options=[];
    await store.save(saved);
    assert.deepEqual((await store.read()).companies[0].options,[]);
    assert.throws(()=>validateState({version:0,companies:[{...company,options:['미지원 옵션']}],events:[]}));
    assert.deepEqual(validateState({version:0,companies:[company],events:[]}).companies[0].options,[]);
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('event options persist independently of company options and can be cleared',async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'bus-event-options-'));
  try{
    const store=createStore(path.join(directory,'admin.json'));
    const options=['유리 - 유막 제거 후 코팅','차체 - 물왁스'];
    const saved=await store.save({version:0,companies:[{...company,options:['차체 - 왁스']}],events:[{...event,service:'간단세차',options}]});
    assert.deepEqual((await store.read()).events[0].options,options);
    saved.events[0].options=[];
    await store.save(saved);
    assert.deepEqual((await store.read()).events[0].options,[]);
    assert.deepEqual((await store.read()).companies[0].options,['차체 - 왁스']);
    assert.throws(()=>validateState({version:0,companies:[company],events:[{...event,options:['지원하지 않는 옵션']}]}));
  }finally{await rm(directory,{recursive:true,force:true});}
});
test('short-term companies persist separately while older companies default to regular contracts',async()=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'bus-contract-type-'));
  try{
    const filename=path.join(directory,'admin.json');const store=createStore(filename);
    await store.save({version:0,events:[],companies:[company,{...company,id:'short-1',name:'단기 업체',contractType:'단기계약',options:['차체 - 왁스']}]});
    const saved=await createStore(filename).read();
    assert.equal(saved.companies[0].contractType,'정기계약');
    assert.equal(saved.companies[1].contractType,'단기계약');
    saved.companies[1].status='종료';await store.save(saved);
    const edited=await store.read();
    assert.equal(edited.companies[1].contractType,'단기계약');
    assert.deepEqual(edited.companies[1].options,['차체 - 왁스']);
    assert.throws(()=>validateState({version:0,events:[],companies:[{...company,contractType:'unknown'}]}));
  }finally{await rm(directory,{recursive:true,force:true});}
});
