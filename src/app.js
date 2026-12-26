import {modules,lessons,tasks,lessonById,taskById,moduleById} from './content.js';
import {assessments,assessmentTaskById,assessmentById} from './assessments.js';
import {practiceHelp} from './practice-help.js';
import {SCHEMA} from './data.js';
import {examSchemas} from './checkpoints.js';
import {SUPPORT_SCHEMA} from './project-data.js';
import {INVENTORY_SCHEMA} from './inventory-data.js';
import {independentProjectById,independentProjectTaskById} from './portfolio.js';
import {reviewSkills,reviewSkillById,reviewStatus,reviewTask,advanceReview} from './review-bank.js';
import {clinicTaskById} from './clinic.js';
import {xrayById,xrayScenarios} from './xray.js';
import {recordActivity,BACKUP_LIMIT,loadProgress,storeProgress,exportProgress,importProgress,progressStorageStatus} from './progress.js';
import {SqlRuntime,queryReadOnly,gradeSQL} from './sql-client.js';
import {taskHistory,renderPage,renderFeedback,renderQueryTable} from './views.js';

const $=(selector,root=document)=>root.querySelector(selector);
const state={
  progress:loadProgress(),engineReady:false,engineError:'',db:null,secondaryDB:null,secondaryPromise:null,
  schema:'orders',filter:'all',activeTaskId:null,result:null,exampleResult:null,previewTable:null,recallFeedback:null,route:null,xrayScenario:'join-fanout',xrayStep:0,xrayResult:null,
  playground:(()=>{try{return localStorage.getItem('sql4learn-playground-v1')||"SELECT status,COUNT(*) AS orders_count\nFROM orders\nGROUP BY status;";}catch{return "SELECT * FROM orders;"}})(),
  loading:false
};
function toast(text){
  const box=$('#toast');if(!box)return;
  box.textContent=text;box.classList.add('visible');clearTimeout(toast.timer);
  toast.timer=setTimeout(()=>box.classList.remove('visible'),3300);
}
function updateStorageWarning(){
 const warning=$('#storage-warning');if(!warning)return;
 const message=progressStorageStatus();
 warning.hidden=!message;$('#storage-warning-text').textContent=message;
}
function progressSave(){state.progress=storeProgress(state.progress);updateSideProgress();updateStorageWarning();}
function updateSideProgress(){
 const done=tasks.filter(task=>state.progress.completed.includes(task.id)).length;
 const pct=Math.round(100*done/tasks.length);
 const line=$('#side-progress-line'),value=$('#side-progress-percent'),caption=$('#side-progress-caption');
 if(line)line.style.width=pct+'%';
 if(value)value.textContent=pct+'%';
 if(caption)caption.textContent=done+' из '+tasks.length+' проверяемых SQL-задач';
}
function currentRoute(){
 const hash=window.location.hash;
 const parts=/^#\/([a-z-]+)(?:\/([a-z0-9-]+))?$/.exec(hash);
 if(!parts)return {page:'home'};
 try{return {page:parts[1],id:parts[2]?decodeURIComponent(parts[2]):null};}
 catch{return {page:'home'};}
}
function activeTask(route){
 if(route.page==='lesson'){
  const lesson=lessonById[route.id];
  if(lesson&&!lesson.tasks.some(task=>task.id===state.activeTaskId))state.activeTaskId=lesson.tasks[0]?.id||null;
 }else if(route.page==='recall'){
  const due=reviewSkills.filter(skill=>reviewStatus(state.progress,skill).due);
  if(!due.some(skill=>skill.id===state.activeTaskId))state.activeTaskId=due[0]?.id||null;
 }else if(route.page==='task'||route.page==='fix')state.activeTaskId=route.id;
 else if(route.page==='project'){
  const project=independentProjectById[route.id];
  if(project&&!project.tasks.some(t=>t.id===state.activeTaskId))state.activeTaskId=project.tasks[0]?.id||null;
 }
 else if(route.page==='exam'){
  const exam=assessmentById[route.id];
  if(exam&&!exam.tasks.some(task=>task.id===state.activeTaskId))state.activeTaskId=exam.tasks.find(t=>!state.progress.completed.includes(t.id))?.id||exam.tasks[0]?.id||null;
 }
}
function updateNav(route,title){
 $('#current-page').textContent=title;
 const page=route.page==='lesson'||route.page==='module'?'course':route.page==='task'?'practice':route.page==='exam'?'review':route.page==='fix'?'clinic':route.page==='project'?'projects':route.page;
 document.querySelectorAll('.primary-nav a').forEach(link=>{
  const active=link.dataset.page===page;link.classList.toggle('active',active);
  if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 });
}
function render({keepScroll=false}={}){
 const previous=window.scrollY,focused=document.activeElement;
 const route=currentRoute(),sameRoute=state.route?.page===route.page&&state.route?.id===route.id;
 let focusSelector=null,selection=null;
 if(keepScroll&&sameRoute&&focused&&$('#app').contains(focused)){
  if(focused.id)focusSelector='#'+CSS.escape(focused.id);
  else{
   const attr=['data-schema','data-filter','data-task-tab','data-exam-tab','data-project-task','data-quiz','data-xray-step','data-xray-scenario','data-action'].find(name=>focused.hasAttribute(name));
   if(attr)focusSelector='['+attr+'="'+CSS.escape(focused.getAttribute(attr))+'"]';
  }
  if(typeof focused.selectionStart==='number')selection={start:focused.selectionStart,end:focused.selectionEnd,direction:focused.selectionDirection,top:focused.scrollTop,left:focused.scrollLeft};
 }
 state.route=route;activeTask(route);
 if(!sameRoute){
  state.previewTable=null;
  if(route.page==='lesson')state.schema=practiceHelp[state.activeTaskId]?.tables[0]||'orders';
 }
 const page=renderPage(state,route);$('#app').innerHTML=page.html;
 $('#app').querySelectorAll('button[data-schema],button[data-filter],button[data-task-tab],button[data-exam-tab],button[data-project-task],button[data-xray-step],button[data-xray-scenario],button[data-quiz]').forEach(button=>button.setAttribute('aria-pressed',String(button.classList.contains('active')||button.classList.contains('correct')||button.classList.contains('wrong'))));
 document.title=page.title+' · SQL4Learn';
 updateStorageWarning();
 updateNav(route,page.title);updateSideProgress();
 document.documentElement.dataset.theme=state.progress.theme;
 if(!keepScroll)window.scrollTo({top:0,behavior:'instant'});
 else window.scrollTo({top:previous,behavior:'instant'});
 if(focusSelector){
  const next=document.querySelector(focusSelector);
  if(next){
   next.focus({preventScroll:true});
   if(selection&&typeof next.setSelectionRange==='function'){
    next.setSelectionRange(Math.min(selection.start,next.value.length),Math.min(selection.end,next.value.length),selection.direction);
    next.scrollTop=selection.top;next.scrollLeft=selection.left;
   }
  }
 }
}
function engineStatus(ready=false,message='',failed=false){
 const pill=$('#engine-status');pill.classList.toggle('ready',ready);pill.classList.toggle('failed',failed);
 pill.querySelector('span').textContent=message|| (ready?'PostgreSQL готов':'Запуск PostgreSQL');
}
async function initDatabase(){
 if(state.loading)return;
 state.db?.close();
 state.loading=true;state.engineReady=false;state.engineError='';
 const database=new SqlRuntime({onState:(status,message='')=>{
  state.engineReady=status==='ready';state.loading=status==='loading';
  state.engineError=status==='failed'?message:'';
  engineStatus(state.engineReady,status==='loading'?'Подключаем PostgreSQL':status==='failed'?'Ошибка PostgreSQL':'PostgreSQL готов',status==='failed');
  render({keepScroll:true});
 }});
 state.db=database;state.secondaryDB=database;
 state.secondaryPromise=database.start().then(()=>database);
 try{await state.secondaryPromise;}
 catch(error){
  console.error('Не удалось запустить PostgreSQL',error);
  state.engineError=String(error.message||error);engineStatus(false,'Ошибка PostgreSQL',true);
  toast('Не удалось загрузить SQL-движок. Проверь соединение и повтори запуск.');
  render({keepScroll:true});
 }finally{state.loading=false;}
}
function getTask(id){return taskById[id]||assessmentTaskById[id]||clinicTaskById[id]||independentProjectTaskById[id]||(reviewSkillById[id]&&reviewStatus(state.progress,reviewSkillById[id]).due?reviewTask(state.progress,reviewSkillById[id]):null);}
function getEditorText(){return $('#sql-editor')?.value||'';}
function currentTaskID(){return state.route?.page==='playground'?'playground':state.activeTaskId;}
function updateHistory(){
 const history=$('#task-history');
 if(history)history.innerHTML=taskHistory(state,currentTaskID());
}
function updateResults(){
 updateHistory();
 const feedback=$('#task-feedback'),output=$('#task-result');
 if(feedback)feedback.innerHTML=renderFeedback(state.result||{});
 if(output)output.innerHTML=state.result?.query?renderQueryTable(state.result.query):'';
}
async function previewSchemaTable(tableName){
 const route=location.hash;
 const exam=state.route?.page==='exam'?assessmentById[state.route.id]:null;
 const project=state.route?.page==='project'?independentProjectById[state.route.id]:null;
 const schema=state.route?.page==='lesson'?SCHEMA:project?.schemaPrefix==='support.'?SUPPORT_SCHEMA:project?.schemaPrefix==='inventory.'?INVENTORY_SCHEMA:examSchemas[exam?.schemaPrefix];
 if(!schema||!Object.hasOwn(schema,tableName))return;
 if(!state.engineReady||!state.db){toast('PostgreSQL ещё запускается.');return;}
 try{
  const query=await queryReadOnly(state.db,'SELECT * FROM '+tableName+' LIMIT 8');
  if(location.hash!==route)return;
  state.previewTable={name:tableName,query};
  render({keepScroll:true});
 }catch(error){toast('Ошибка исследования данных: '+String(error.message||error).slice(0,160));}
}
async function runLessonExample(id){
 if(!state.engineReady||!state.db){toast('PostgreSQL ещё запускается.');return;}
 const lesson=lessonById[id];
 if(!lesson||state.route?.page!=='lesson'||state.route.id!==id)return;
 const predictionRaw=document.querySelector('#example-prediction')?.value?.trim()||'';
 const forecast=/^\d{1,7}$/.test(predictionRaw)&&Number(predictionRaw)<=1000000?Number(predictionRaw):null;
 const button=document.querySelector('[data-action="run-example"]');
 if(button)button.disabled=true;
 const host=document.querySelector('#lesson-example-result');
 if(host)host.innerHTML='<div class="feedback info">Выполняем пример в PostgreSQL…</div>';
 try{
  const query=await queryReadOnly(state.db,lesson.example);
  if(state.route?.page!=='lesson'||state.route.id!==id)return;
  state.exampleResult={lessonId:id,query,forecast};
 }catch(error){
  if(state.route?.page!=='lesson'||state.route.id!==id)return;
  state.exampleResult={lessonId:id,error:String(error.message||error)};
 }finally{
  if(state.route?.page==='lesson'&&state.route.id===id){
   render({keepScroll:true});
   document.getElementById('lesson-example-result')?.scrollIntoView({block:'nearest'});
  }
 }
}
async function runXray(){
 if(!state.engineReady||!state.db){toast('PostgreSQL ещё запускается.');return;}
 const scenario=xrayById[state.xrayScenario],step=scenario?.steps[state.xrayStep];
 if(!step)return;
 const id=scenario.id,index=state.xrayStep;
 try{
  const query=await queryReadOnly(state.db,step.sql);
  if(state.xrayScenario!==id||state.xrayStep!==index)return;
  state.xrayResult={scenario:id,index,query};
 }catch(error){state.xrayResult={scenario:id,index,error:String(error.message||error)};}
 render({keepScroll:true});
 document.getElementById('xray-result')?.scrollIntoView({block:'nearest'});
}
async function runQuery(mode,id){
 if(state.loading||!state.engineReady||!state.db){toast('PostgreSQL ещё запускается.');return;}
 if(id!==currentTaskID()){toast('Открой нужное задание.');return;}
 if(mode==='check'&&id==='playground')mode='run';
 if(state.result?.loading)return;
 const sql=getEditorText().trim();
 if(!sql){toast('SQL-редактор пуст.');return;}
 const request=state.queryRequest=(state.queryRequest||0)+1,routeAtStart=location.hash;
 const isCurrent=()=>request===state.queryRequest&&location.hash===routeAtStart&&id===currentTaskID();
 const button=$(`[data-action="${mode}"]`);if(button)button.disabled=true;
 state.result={taskId:id,loading:true};updateResults();
 try{
  if(mode==='check'){
    const task=getTask(id);if(!task)throw new Error('Задание не найдено.');
    if(!state.secondaryPromise)throw new Error('Контрольная база пока не готова.');
    const alt=await state.secondaryPromise;
    const grade=await gradeSQL(task,sql,state.db,alt);
    if(!isCurrent())return;
    recordActivity(state.progress,id,grade.ok?'success':grade.case==='alternate'?'alternate':grade.primary.type);
    if(grade.ok){
      if(reviewSkillById[id]){
        state.progress.review[id]=advanceReview(state.progress.review[id],true);
        state.progress.drafts[id]='';
        progressSave();
        const interval=state.progress.review[id].level===1?'1 день':state.progress.review[id].level===2?'3 дня':state.progress.review[id].level===3?'7 дней':'30 дней';
        if(!isCurrent())return;
        state.recallFeedback={ok:true,message:'Задача решена на обоих наборах данных. Следующая проверка этого навыка — примерно через '+interval+'.'};
        state.result=null;render({keepScroll:true});return;
      }
      state.progress.completed=[...new Set([...state.progress.completed,id])];progressSave();
      if(!isCurrent())return;
      state.result={taskId:id,passed:true,query:grade.actual};
      render({keepScroll:true});
      $('#task-feedback')?.scrollIntoView({block:'nearest'});
      return;
    }
    const outcome=grade.case==='alternate'?grade.secondary:grade.primary;
    if(!isCurrent())return;
    state.result={taskId:id,gradeFailed:true,message:grade.case==='alternate'?
      'На исходных данных ответ верен, но на изменённом наборе — нет. '+outcome.message:outcome.message,
      query:grade.actual,details:state.route?.page==='lesson'?outcome.details:null};
    if(reviewSkillById[id]){
      state.progress.review[id]=advanceReview(state.progress.review[id],false);
      progressSave();
      state.recallFeedback={ok:false,message:'Ответ не совпал с эталоном. Навык вернулся к первому интервалу — исправь запрос и попробуй ещё раз.'};
      render({keepScroll:true});
    }else progressSave();
  }else{
    const query=await queryReadOnly(state.db,sql);
    if(!isCurrent())return;
    state.result={taskId:id,query,message:'Запрос выполнен. Для зачёта нажми «Проверить SQL»: система сравнит результат ещё и с изменёнными данными.'};
  }
 }catch(error){
  if(isCurrent()){
    if(mode==='check'&&(/^[0-9A-Z]{5}$/.test(error.code)||error.code==='SQL_INPUT')){
      recordActivity(state.progress,id,'sql');progressSave();
    }
    state.result={taskId:id,error:String(error.message||error),code:error.code};
  }
 }finally{
  if(button)button.disabled=false;
  if(isCurrent())updateResults();
 }
}
function recordHint(id){
 recordActivity(state.progress,id,'hint');
 progressSave();updateHistory();
}
function showHint(task){
 recordHint(task.id);
 const l=task?.lessonId?lessonById[task.lessonId]:null;
 const text=l?.insight||'Определи зерно итоговой таблицы, затем проверь условия, JOIN и порядок вычислений.';
 toast(text.slice(0,300));
}
function showSolution(task){
 if(!state.progress.completed.includes(task.id)){toast('Эталонный SQL откроется после самостоятельного зачёта. Сначала попробуй решить задачу.');return;}
 state.result={taskId:task.id,message:'Эталонный вариант (один из возможных): '+task.sql};
 updateResults();
}
function onClick(event){
 const resume=event.target.closest('a[data-resume]');
 if(resume){state.activeTaskId=resume.dataset.resume;return;}
 const next=event.target.closest('a[href^="#/lesson/"]');
 if(next&&state.route?.page==='home'){
  const lesson=lessonById[next.hash.split('/').at(-1)];
  state.activeTaskId=lesson?.tasks.find(t=>!state.progress.completed.includes(t.id))?.id;
 }
 const button=event.target.closest('button,[data-schema],[data-task-tab],[data-exam-tab],[data-project-task],[data-recall-skill],[data-filter],[data-scroll],[data-xray-scenario],[data-xray-step]');
 if(!button)return;
 if(button.id==='menu-toggle'){toggleMenu();return;}
 if(button.id==='theme-toggle'){
  state.progress.theme=state.progress.theme==='dark'?'light':'dark';progressSave();render({keepScroll:true});return;
 }
 if(button.id==='export-button'||button.id==='storage-export'){exportFile();return;}
 if(button.dataset.schema){state.schema=button.dataset.schema;state.previewTable=null;render({keepScroll:true});return;}
 if(button.dataset.xrayScenario){state.xrayScenario=button.dataset.xrayScenario;state.xrayStep=0;state.xrayResult=null;render({keepScroll:true});return;}
 if(button.dataset.xrayStep){const [scenario,index]=button.dataset.xrayStep.split(':');if(xrayById[scenario]?.steps[Number(index)]){state.xrayScenario=scenario;state.xrayStep=Number(index);state.xrayResult=null;render({keepScroll:true});}return;}
 if(button.dataset.filter){state.filter=button.dataset.filter;render({keepScroll:true});return;}
 if(button.dataset.recallSkill){
  const skill=reviewSkillById[button.dataset.recallSkill];
  if(state.route?.page==='recall'&&skill&&reviewStatus(state.progress,skill).due){
    state.queryRequest=(state.queryRequest||0)+1;
    state.activeTaskId=skill.id;state.result=null;state.recallFeedback=null;
    const tables=practiceHelp[state.activeTaskId]?.tables;
  if(state.route.page==='lesson'&&tables?.length&&!tables.includes(state.schema)){
   state.schema=tables[0];state.previewTable=null;
  }
  render({keepScroll:true});document.getElementById('task-editor')?.scrollIntoView({block:'start'});
  }
  return;
 }
 if(button.dataset.scroll){
  const target=document.getElementById(button.dataset.scroll);
  target?.scrollIntoView({behavior:'smooth',block:'start'});
  if(button.dataset.scroll==='lesson-schema')target?.querySelector('button.active')?.focus({preventScroll:true});
  if(button.dataset.scroll==='task-editor')target?.querySelector('textarea')?.focus({preventScroll:true});
  if(button.dataset.scroll==='lesson-quiz')target?.querySelector('button')?.focus({preventScroll:true});
  return;
 }
 if(button.dataset.taskTab||button.dataset.examTab||button.dataset.projectTask||button.dataset.continueTask){
  state.queryRequest=(state.queryRequest||0)+1;
  state.activeTaskId=button.dataset.taskTab||button.dataset.examTab||button.dataset.projectTask||button.dataset.continueTask;state.result=null;
  render({keepScroll:true});document.getElementById('task-editor')?.scrollIntoView({block:'start'});
  if(button.dataset.continueTask)$('#sql-editor')?.focus({preventScroll:true});
  return;
 }
 if(button.dataset.quiz!==undefined){
  const l=lessonById[button.dataset.lesson];
  if(l){state.progress.quiz[l.id]=Number(button.dataset.quiz);progressSave();render({keepScroll:true});}
  return;
 }
 const action=button.dataset.action,id=button.dataset.taskId||currentTaskID(),task=getTask(id);
 if(!action)return;
 if(action==='preview-schema'){previewSchemaTable(button.dataset.tableName);return;}
 if(action==='run-example'){runLessonExample(button.dataset.exampleId);return;}
 if(action==='xray-run'){runXray();return;}
 if(action==='check'||action==='run'){runQuery(action,id);return;}
 if(action==='hint'&&task){showHint(task);return;}
 if(action==='solution'&&task){showSolution(task);return;}
 if(action==='read'){
  const l=lessonById[button.dataset.lesson];if(!l)return;
  if(!state.progress.read.includes(l.id))state.progress.read.push(l.id);
  progressSave();render({keepScroll:true});return;
 }
 if(action==='sample'){state.playground="SELECT status,COUNT(*) AS orders_count\nFROM orders\nGROUP BY status\nORDER BY orders_count DESC;";updatePlayground();return;}
 if(action==='reset-playground'){state.playground='';updatePlayground();return;}
 if(action==='retry-engine'){initDatabase();return;}
}
function updatePlayground(){
 const textarea=$('#sql-editor');if(textarea)textarea.value=state.playground;
 try{localStorage.setItem('sql4learn-playground-v1',state.playground);}catch{}
}
function onInput(event){
 if(event.target?.id==='project-notes'){
  const id=event.target.dataset.projectId;
  if(independentProjectById[id]){state.progress.projectNotes[id]=event.target.value.slice(0,4000);progressSave();}
  return;
 }
 if(event.target?.id!=='sql-editor')return;
 if(state.result){
  state.queryRequest=(state.queryRequest||0)+1;state.result=null;updateResults();
  for(const button of document.querySelectorAll('[data-action="check"],[data-action="run"]'))button.disabled=!state.engineReady;
 }
 const key=event.target.dataset.draft;
 if(key==='playground'){state.playground=event.target.value;try{localStorage.setItem('sql4learn-playground-v1',state.playground);}catch{}}
 else if(getTask(key)){state.progress.drafts[key]=event.target.value;progressSave();}
}
function toggleMenu(open){
 const sidebar=$('#sidebar'),button=$('#menu-toggle');
 const focusInside=sidebar.contains(document.activeElement);
 const show=typeof open==='boolean'?open:!sidebar.classList.contains('open');
 sidebar.classList.toggle('open',show);
 button.setAttribute('aria-expanded',String(show));
 let backdrop=$('#mobile-backdrop');
 if(show&&!backdrop){backdrop=document.createElement('div');backdrop.id='mobile-backdrop';backdrop.className='mobile-backdrop';backdrop.addEventListener('click',()=>toggleMenu(false));document.body.append(backdrop);}
 if(show)sidebar.querySelector('a,button')?.focus({preventScroll:true});
 if(!show){backdrop?.remove();if(focusInside)button.focus({preventScroll:true});}
}
function exportFile(){
 const blob=new Blob([exportProgress(state.progress)],{type:'application/json;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sql4learn-progress.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),500);toast('Резервная копия подготовлена.');
}
async function importFile(event){
 const file=event.target.files?.[0];event.target.value='';
 if(!file)return;
 try{
  if(file.size>BACKUP_LIMIT)throw new Error('Резервная копия больше 24 МБ.');
  const next=importProgress(await file.text());
  if(!window.confirm('Заменить текущие результаты и черновики данными из выбранного файла?'))return;
  state.queryRequest=(state.queryRequest||0)+1;state.result=null;state.activeTaskId=null;state.recallFeedback=null;
  state.progress=storeProgress(next,{restore:true});render({keepScroll:true});
  toast(progressStorageStatus()?'Копия открыта. Проверь предупреждение о сохранении.':'Прогресс успешно восстановлен.');
 }catch(error){toast('Импорт не выполнен: '+error.message);}
}
function bind(){
 document.querySelector('.skip-link')?.addEventListener('click',event=>{event.preventDefault();$('#app').focus();$('#app').scrollIntoView({block:'start'});});
 document.addEventListener('click',onClick);
 document.addEventListener('toggle',event=>{
  if(event.target.matches?.('.lesson-hints details[open]')&&event.target.isConnected)
    recordHint(currentTaskID());
 },true);
 document.addEventListener('input',onInput);
 document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key==='Enter'&&document.activeElement?.id==='sql-editor'){
    event.preventDefault();runQuery(state.route?.page==='playground'?'run':'check',currentTaskID());
  }
  if(event.key==='Escape')toggleMenu(false);
 });
 window.addEventListener('hashchange',()=>{state.queryRequest=(state.queryRequest||0)+1;state.result=null;state.recallFeedback=null;state.exampleResult=null;toggleMenu(false);render();$('#app').focus({preventScroll:true});try{state.progress.lastRoute=window.location.hash;progressSave();}catch{}});
 $('#import-file').addEventListener('change',importFile);
 window.addEventListener('error',event=>console.error('Ошибка приложения:',event.error||event.message));
}
function boot(){
 document.documentElement.dataset.theme=state.progress.theme;
 if(!location.hash||location.hash==='#')location.hash=state.progress.lastRoute||'#/home';
 bind();render();initDatabase();
}
boot();
