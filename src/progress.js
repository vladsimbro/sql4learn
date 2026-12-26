import {lessons,tasks} from './content.js';
import {supplementaryLessonPractice} from './curriculum-practice.js';
import {assessmentTasks} from './assessments.js';
import {clinicTasks} from './clinic.js';
import {independentProjects,independentProjectTasks} from './portfolio.js';
import {reviewSkills} from './review-bank.js';
export const STORAGE_KEY='sql4learn-progress-v1';
// Never overwrite unreadable data on navigation. Only confirmed restore can replace it.
let storageReadError='',storageWriteError='';
export function progressStorageStatus(){return [storageReadError,storageWriteError].filter(Boolean).join(' ');}
export function initialProgress(){return {version:1,curriculumVersion:2,legacyMastered:[],completed:[],quiz:{},read:[],drafts:{},notes:{},projectNotes:{},activity:{},review:{},theme:'light',lastRoute:'#/home'};}
const ids=new Set([...tasks,...assessmentTasks,...clinicTasks,...independentProjectTasks].map(item=>item.id)),lessonIds=new Set(lessons.map(lesson=>lesson.id)),projectIds=new Set(independentProjects.map(project=>project.id)),reviewIds=new Set(reviewSkills.map(skill=>skill.id)),draftIds=new Set([...ids,...reviewIds]);
const optionalPracticeIds=new Set(supplementaryLessonPractice.map(entry=>entry.task.id));
const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)?obj:{};
const safeRecord=(input,allowed,keyLimit=10000)=>Object.fromEntries(Object.entries(record(input)).filter(([k,v])=>allowed.has(k)&&typeof v==='string'&&v.length<=keyLimit));
// The journal contains no SQL. Totals outlive the last eight checks per task.
const outcomes=new Set(['success','columns','types','rows','values','sql','alternate']);
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1000000):0;
function normalizeActivity(input){
 const activity={};
 for(const [id,entry] of Object.entries(record(input))){
  if(!draftIds.has(id))continue;
  const item=record(entry);
  const recent=(Array.isArray(item.recent)?item.recent:[]).slice(-8)
    .filter(x=>outcomes.has(x?.outcome)&&Number.isSafeInteger(x.at)&&x.at>=0&&x.at<=8640000000000000)
    .map(({outcome,at})=>({outcome,at}));
  activity[id]={checks:count(item.checks),hints:count(item.hints),recent,
    firstPass:['solo','assisted'].includes(item.firstPass)?item.firstPass:null};
 }
 return activity;
}
export function recordActivity(progress,id,outcome,at=Date.now()){
 if(!draftIds.has(id)||(!outcomes.has(outcome)&&outcome!=='hint'))return;
 const item=progress.activity[id]??={checks:0,hints:0,recent:[],firstPass:null};
 if(outcome==='hint'){item.hints++;return;}
 item.checks++;
 item.recent=[...item.recent,{outcome,at}].slice(-8);
 if(outcome==='success'&&!item.firstPass&&!progress.completed.includes(id))
  item.firstPass=item.hints?'assisted':'solo';
}
export const BACKUP_LIMIT=24*1024*1024;
export function normalizeProgress(value){
  const x=record(value);
  if(x.version!==undefined&&x.version!==1)throw new Error('Неподдерживаемая версия сохранения.');
  const completed=[...new Set((Array.isArray(x.completed)?x.completed:[]).filter(id=>ids.has(id)))];
  const quiz=Object.fromEntries(Object.entries(record(x.quiz)).filter(([key,val])=>lessonIds.has(key)&&Number.isInteger(val)&&val>=0&&val<=9));
  // Old progress completed before extra exercises were added must not regress.
  // New learners (curriculumVersion:2) must solve the updated lesson in full.
  const historical=x.curriculumVersion===2?[]:lessons.filter(lesson=>{
    const originalTasks=lesson.tasks.filter(task=>!optionalPracticeIds.has(task.id));
    return originalTasks.length>0&&originalTasks.every(task=>completed.includes(task.id))&&quiz[lesson.id]===lesson.quiz.correct;
  }).map(lesson=>lesson.id);
  const legacyMastered=[...new Set([...(Array.isArray(x.legacyMastered)?x.legacyMastered:[]),...historical].filter(id=>lessonIds.has(id)))];
  return {
    version:1,
    curriculumVersion:2,
    legacyMastered,
    completed,
    quiz,
    read:[...new Set((Array.isArray(x.read)?x.read:[]).filter(id=>lessonIds.has(id)))],
    activity:normalizeActivity(x.activity),
    drafts:safeRecord(x.drafts,draftIds,20000),
    notes:safeRecord(x.notes,lessonIds,4000),
    projectNotes:safeRecord(x.projectNotes,projectIds,4000),
    review:Object.fromEntries(Object.entries(record(x.review)).filter(([key,value])=>reviewIds.has(key)&&value&&typeof value==='object'&&!Array.isArray(value)).map(([key,value])=>[key,{
      level:Number.isInteger(value.level)?Math.min(4,Math.max(0,value.level)):0,
      ...(Number.isSafeInteger(value.round)&&value.round>=0?{round:value.round}:{}),
      nextDueAt:typeof value.nextDueAt==='number'&&Number.isFinite(value.nextDueAt)&&value.nextDueAt>=0?Math.min(value.nextDueAt,4102444800000):0,
      misses:Number.isInteger(value.misses)?Math.min(100000,Math.max(0,value.misses)):0
    }])),
    theme:x.theme==='dark'?'dark':'light',
    lastRoute:typeof x.lastRoute==='string'&&/^#\/[A-Za-z0-9/_-]+$/.test(x.lastRoute)?x.lastRoute:'#/home'
  };
}
export function loadProgress(){
 let saved;
 try{saved=localStorage.getItem(STORAGE_KEY);}
 catch{
  storageReadError='Не удалось прочитать прогресс из хранилища браузера. Открыт пустой учебный маршрут. Экспортируйте новые результаты перед закрытием страницы.';
  return initialProgress();
 }
 try{
  if(saved===null)return initialProgress();
  const data=JSON.parse(saved);
  if(!Array.isArray(data?.completed))throw new Error('Invalid progress');
  return normalizeProgress(data);
 }
 catch{
  storageReadError='Сохранённый прогресс повреждён или имеет неподдерживаемый формат. Открыт пустой учебный маршрут. Автосохранение приостановлено. Если есть резервная копия, восстановите её. Экспортируйте новые результаты перед выходом.';
  return initialProgress();
 }
}
export function storeProgress(value,{restore=false}={}){
 const normal=normalizeProgress(value);
 if(storageReadError&&!restore){
  storageWriteError='Не удалось сохранить прогресс в браузере. Экспортируйте прогресс перед закрытием вкладки.';
  return normal;
 }
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(normal));storageWriteError='';storageReadError='';}
 catch(error){
  const full=error?.name==='QuotaExceededError'||error?.name==='NS_ERROR_DOM_QUOTA_REACHED';
  storageWriteError=(full?'Хранилище браузера заполнено. ':'Не удалось сохранить прогресс в браузере. ')+
   'Последние изменения доступны только в этой вкладке. Экспортируйте прогресс перед её закрытием.';
 }
 return normal;
}
export function exportProgress(value){
 return JSON.stringify({product:'SQL4Learn',format:1,createdAt:new Date().toISOString(),progress:normalizeProgress(value)},null,2);
}
export function importProgress(text){
 if(text.length>BACKUP_LIMIT)throw new Error('Файл прогресса слишком большой.');
 let data;try{data=JSON.parse(text);}catch{throw new Error('Это не JSON-файл прогресса.');}
 if(!data||data.product!=='SQL4Learn'||data.format!==1||!Array.isArray(data.progress?.completed))throw new Error('Неизвестный формат резервной копии.');
 return normalizeProgress(data.progress);
}
export const mastery=(progress,lesson)=>({
 grandfathered:Array.isArray(progress.legacyMastered)&&progress.legacyMastered.includes(lesson.id),
 read:progress.read.includes(lesson.id),
 quiz:progress.quiz[lesson.id]===lesson.quiz.correct,
 total:lesson.tasks.length,
 completed:lesson.tasks.filter(task=>progress.completed.includes(task.id)).length
});
