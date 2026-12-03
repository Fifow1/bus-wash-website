import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
import path from 'node:path';

const textFields = {
  companies:{id:80,name:100,contact:60,phone:40,address:200,start:10,status:20,count:5,service:30,frequency:100,notes:2000},
  events:{id:80,title:100,companyId:80,date:10,time:5,service:30,count:5,status:20,assignee:60,location:200,notes:2000},
};
function date(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const d=new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===value;
}
export function validateState(input){
  if(!input||!Number.isSafeInteger(input.version)||input.version<0)throw new Error('데이터 버전이 올바르지 않습니다.');
  const result={version:input.version};
  for(const kind of ['companies','events']){
    if(!Array.isArray(input[kind])||input[kind].length>20000)throw new Error('등록 데이터 형식이나 개수를 확인해 주세요.');
    const ids=new Set();
    result[kind]=input[kind].map(record=>{
      if(!record||typeof record!=='object')throw new Error('등록 정보를 확인해 주세요.');
      const clean={};
      for(const [key,max] of Object.entries(textFields[kind])){
        const value=record[key]??'';
        if(typeof value!=='string'||value.length>max)throw new Error('입력 항목의 길이와 형식을 확인해 주세요.');
        clean[key]=value.trim();
      }
      if(!/^[\w-]{1,80}$/.test(clean.id)||ids.has(clean.id))throw new Error('중복되거나 올바르지 않은 ID입니다.');
      ids.add(clean.id);
      if(clean.count&&(!/^\d+$/.test(clean.count)||Number(clean.count)<1||Number(clean.count)>10000))throw new Error('차량 대수는 1~10000 사이의 정수로 입력해 주세요.');
      if(kind==='companies')clean.service='간단세차';
      if(!['간단세차','실외 세차','실내 청소','실내·실외 통합','코팅·광택','기타'].includes(clean.service))throw new Error('서비스를 선택해 주세요.');
      const options=record.options??[];
      const allowed=['유리 - 유막 제거 후 코팅','차체 - 유리막코팅','차체 - 왁스','차체 - 물왁스'];
      if(!Array.isArray(options)||options.length>4||options.some(option=>!allowed.includes(option)))throw new Error('추가 옵션을 확인해 주세요.');
      clean.options=[...new Set(options)];
      if(kind==='companies'){
        clean.contractType=record.contractType||'정기계약';
        if(!['정기계약','단기계약'].includes(clean.contractType))throw new Error('계약 유형을 확인해 주세요.');
        if(!clean.name||!date(clean.start))throw new Error('업체명과 계약 시작일을 확인해 주세요.');
        if(!['계약 중','중지','종료'].includes(clean.status))throw new Error('계약 상태를 확인해 주세요.');
      }else{
        if(!clean.title||!date(clean.date)||(clean.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(clean.time)))throw new Error('일정명, 날짜와 시간을 확인해 주세요.');
        if(!['예정','진행 중','완료','취소'].includes(clean.status))throw new Error('일정 상태를 확인해 주세요.');
      }
      return clean;
    });
  }
  const companies=new Set(result.companies.map(c=>c.id));
  if(result.events.some(e=>e.companyId&&!companies.has(e.companyId)))throw new Error('일정에 연결된 업체가 없습니다. 연결된 일정이 있는 업체는 삭제할 수 없습니다.');
  return result;
}
export function createStore(filename){
  let queue=Promise.resolve();
  async function read(){
    try{return validateState(JSON.parse(await readFile(filename,'utf8')));}
    catch(error){if(error.code==='ENOENT')return {version:0,companies:[],events:[]};throw error;}
  }
  function save(input){
    const operation=queue.then(async()=>{
      const next=validateState(input);const current=await read();
      if(next.version!==current.version){const error=new Error('데이터가 변경되었습니다. 최신 정보를 다시 불러와 주세요.');error.status=409;throw error;}
      next.version++;
      await mkdir(path.dirname(filename),{recursive:true});
      const temporary=filename+'.tmp';
      await writeFile(temporary,JSON.stringify(next,null,2),'utf8');
      await rename(temporary,filename);
      return next;
    });
    queue=operation.catch(()=>{});
    return operation;
  }
  return {read,save};
}
