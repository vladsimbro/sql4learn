import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {examSeed,examAlternate,checkpoints} from '../src/checkpoints.js';
import {assessmentTaskById,assessments} from '../src/assessments.js';
import {lessons,tasks,modules} from '../src/content.js';
import {independentProjectTasks} from '../src/portfolio.js';
import {initialProgress,normalizeProgress,recordActivity,importProgress,exportProgress} from '../src/progress.js';
import {compareResults,gradeSQL} from '../src/sql.js';
import {nextStep,renderReview} from '../src/views.js';

test('Progress distinguishes practice, assistance, retries and historical credit',()=>{
 const p=initialProgress();
 recordActivity(p,'start-1','hint');
 for(let i=1;i<=12;i++)recordActivity(p,'start-1','rows',i);
 recordActivity(p,'start-1','success',13);
 recordActivity(p,'start-1','success',14);
 recordActivity(p,'start-2','sql');
 recordActivity(p,'start-2','success');
 recordActivity(p,'start-2','hint');
 p.completed=['start-1','start-2','start-3'];
 recordActivity(p,'start-3','success');
 p.drafts['start-1']='x'.repeat(15000);
 const saved=importProgress(exportProgress(p));
 assert.deepEqual(saved,p);
 assert.equal(saved.activity['start-1'].firstPass,'assisted');
 assert.equal(saved.activity['start-1'].checks,14);
 assert.equal(saved.activity['start-1'].recent.length,8);
 assert.equal(saved.activity['start-2'].firstPass,'solo');
 assert.equal(saved.activity['start-3'].firstPass,null);
 assert.match(renderReview({progress:saved}),/Нет истории/);
 const invalid=normalizeProgress({activity:{bogus:{},'start-1':{hints:-1,firstPass:'yes',recent:[{at:0,outcome:'<img>'}]}}});
 assert.deepEqual(invalid.activity,{'start-1':{checks:0,hints:0,recent:[],firstPass:null}});
 assert.throws(()=>importProgress('{"product":"SQL4Learn","format":1,"progress":{}}'));
});

test('The recommended route includes quizzes, all exams and projects, and ends',()=>{
 const progress=initialProgress(),state={progress};
 assert.equal(nextStep(state).href,'#/lesson/first-query');
 progress.completed=tasks.map(t=>t.id);
 assert.equal(nextStep(state).href,'#/lesson/first-query');
 for(const l of lessons)progress.quiz[l.id]=l.quiz.correct;
 for(const a of assessments){
  assert.equal(nextStep(state).href,'#/exam/'+a.id);
  progress.completed.push(...a.tasks.map(t=>t.id));
 }
 assert.match(nextStep(state).href,/^#\/project\//);
 progress.completed.push(...independentProjectTasks.map(t=>t.id));
 assert.equal(nextStep(state).href,'#/review');
 assert.equal(modules.length,9);
});

test('PostgreSQL types survive empty sets, NULL and exact decimal comparison',async()=>{
 const db=await PGlite.create();
 const check=async(a,b)=>compareResults(await db.query('SELECT '+a),await db.query('SELECT '+b));
 try{
  assert.equal((await check('1 AS n','1.000 AS n')).ok,true);
  assert.equal((await check('0.0000001::float AS n','0.0000001 AS n')).ok,true);
  assert.equal((await check('100000000000000000000.001 AS n','100000000000000000000.002 AS n')).ok,false);
  assert.equal((await check("'1.00' AS n",'1.00 AS n')).type,'types');
  assert.equal((await check('NULL::date AS n','NULL::timestamp AS n')).type,'types');
  assert.equal((await check('1 AS n WHERE false','true AS n WHERE false')).type,'types');
  assert.equal((await check("DATE '2026-03-01' AS n","TIMESTAMP '2026-03-01' AS n")).type,'types');
 }finally{await db.close();}
});

test('New exams distinguish working reports from shortcuts on hidden cases',async()=>{
 const db=await PGlite.create(),alt=await PGlite.create();
 try{
  await db.exec(examSeed);await alt.exec(examSeed+examAlternate);
  assert.deepEqual(checkpoints.map(a=>a.tasks.length),[4,5,4]);
  const grade=(id,sql)=>gradeSQL(assessmentTaskById[id],sql,db,alt);
  for(const a of checkpoints)for(const task of a.tasks){
   const same=await grade(task.id,task.sql);
   assert.equal(same.ok,true);
   const other=await alt.query(task.sql);
   assert.equal(compareResults(same.actual,other,task.ordered).ok,false,task.id+' must change across fixtures');
  }
  assert.equal((await grade('bike-range',"SELECT ride_id,minutes FROM bike.rides WHERE minutes>10 AND minutes<=30 AND zone IN ('A','B')")).ok,false);
  assert.equal((await grade('stage-buyers','SELECT s.show_id,COUNT(t.buyer_id) AS buyers FROM stage.shows s LEFT JOIN stage.sales t ON s.show_id=t.show_id AND t.paid GROUP BY s.show_id')).ok,false);
  assert.equal((await grade('stage-revenue','SELECT s.show_id,s.title,COALESCE(SUM(DISTINCT t.price),0) AS revenue FROM stage.shows s LEFT JOIN stage.sales t ON t.show_id=s.show_id AND t.paid GROUP BY s.show_id,s.title')).ok,false);
  assert.equal((await grade('stage-empty','SELECT show_id,title FROM stage.shows WHERE show_id NOT IN (SELECT show_id FROM stage.sales WHERE paid)')).ok,true);
  assert.equal((await grade('studio-last','SELECT DISTINCT ON (member_id) member_id,visit_id,minutes FROM studio.visits ORDER BY member_id,visited_at DESC,visit_id ASC')).case,'alternate');
  assert.equal((await grade('studio-running','SELECT visit_id,SUM(minutes) OVER(PARTITION BY member_id ORDER BY visited_at) AS running_minutes FROM studio.visits')).case,'alternate');
 }finally{await db.close();await alt.close();}
});
