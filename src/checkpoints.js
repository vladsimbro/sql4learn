// Unfamiliar domains for checking transfer. Names in the explorer are valid SQL.
export const examSchemas={
 'bike.':{
  'bike.rides':[['ride_id','integer · PK'],['zone','text'],['minutes','integer'],['fee','numeric'],['pass_id','integer · NULL']]
 },
 'stage.':{
  'stage.shows':[['show_id','integer · PK'],['title','text']],
  'stage.sales':[['sale_id','integer · PK'],['show_id','integer · FK'],['buyer_id','integer'],['paid','boolean'],['price','integer']]
 },
 'studio.':{
  'studio.members':[['member_id','integer · PK'],['joined','date']],
  'studio.visits':[['visit_id','integer · PK'],['member_id','integer · FK'],['visited_at','timestamp'],['minutes','integer']]
 }
};
export const examSeed=`
CREATE SCHEMA bike;
CREATE TABLE bike.rides(ride_id int PRIMARY KEY,zone text NOT NULL,minutes int NOT NULL,fee numeric(8,2) NOT NULL,pass_id int);
INSERT INTO bike.rides VALUES (1,'A',10,40,NULL),(2,'B',20,90,4),(3,'B',30,120,NULL),
 (4,'C',31,120,NULL),(5,'A',9,15,2),(6,'A',25,90,NULL),(7,'C',15,60,1);
CREATE SCHEMA stage;
CREATE TABLE stage.shows(show_id int PRIMARY KEY,title text NOT NULL);
CREATE TABLE stage.sales(sale_id int PRIMARY KEY,show_id int NOT NULL REFERENCES stage.shows,buyer_id int NOT NULL,paid boolean NOT NULL,price int NOT NULL);
INSERT INTO stage.shows VALUES (1,'Море'),(2,'Лёд'),(3,'Пульс'),(4,'Север');
INSERT INTO stage.sales VALUES (1,1,7,true,500),(2,1,7,true,500),(3,1,8,true,350),
 (4,2,9,false,700),(5,3,7,true,400),(6,3,8,false,500);
CREATE SCHEMA studio;
CREATE TABLE studio.members(member_id int PRIMARY KEY, joined date NOT NULL);
CREATE TABLE studio.visits(visit_id int PRIMARY KEY,member_id int NOT NULL REFERENCES studio.members,visited_at timestamp NOT NULL,minutes int NOT NULL);
INSERT INTO studio.members VALUES (1,'2026-01-30'),(2,'2026-01-15'),(3,'2026-02-14'),(4,'2026-03-01');
INSERT INTO studio.visits VALUES (1,1,'2026-01-31 18:00',30),(2,1,'2026-02-01',45),(3,1,'2026-02-02',20),
 (4,2,'2026-01-20',60),(5,3,'2026-02-28 23:59',30),(6,3,'2026-04-01',90);`;
export const examAlternate=`
INSERT INTO bike.rides VALUES (8,'D',10,120,NULL),(9,'C',30,0,9),(10,'D',45,150,3),(11,'B',15,45,NULL),(12,'D',15,40,NULL);
UPDATE bike.rides SET fee=125 WHERE ride_id=2;
INSERT INTO stage.shows VALUES (5,'Море'),(6,'Лёд');
INSERT INTO stage.sales VALUES (7,5,8,true,500),(8,5,8,true,500),(9,2,9,false,1100),
 (10,3,4,true,600),(11,5,1,false,800),(12,1,9,true,0);
INSERT INTO studio.members VALUES (5,'2026-02-28'),(6,'2026-04-01');
INSERT INTO studio.visits VALUES (7,5,'2026-03-01',20),(8,5,'2026-03-01',40),(9,2,'2026-02-28',25),
 (10,2,'2026-02-28',25),(11,1,'2026-02-02',60),(12,6,'2026-04-02',25);`;

export const checkpoints=[
 {id:'beginner',after:'filter',schemaPrefix:'bike.',title:'Первый рубеж · велопрокат',
  description:'Каждая поездка хранится в bike.rides. fee — стоимость в рублях, pass_id — номер абонемента, если он есть. Напиши четыре запроса без подсказок.',
  skills:['Выбор полей','Границы диапазона','Пропуски','Порядок'],tasks:[
   {id:'bike-cost',title:'Парная поездка',prompt:'Сколько стоили бы две одинаковые поездки по тарифу каждой строки? Верни ride_id и удвоенную стоимость как pair_fee для всех поездок.',sql:'SELECT ride_id,fee*2 AS pair_fee FROM bike.rides'},
   {id:'bike-range',title:'Средние поездки',prompt:'Выведи ride_id и minutes для поездок длительностью от 10 до 30 минут включительно в зонах A и B.',sql:"SELECT ride_id,minutes FROM bike.rides WHERE minutes BETWEEN 10 AND 30 AND zone IN ('A','B')"},
   {id:'bike-pass',title:'Разовые визиты',prompt:'Верни без повторов зоны zone, где была хотя бы одна поездка без абонемента длительностью не меньше 15 минут.',sql:'SELECT DISTINCT zone FROM bike.rides WHERE pass_id IS NULL AND minutes>=15'},
   {id:'bike-top',title:'Дорогие поездки',prompt:'Покажи ride_id и fee трёх самых дорогих поездок по убыванию стоимости. При равной стоимости первым идёт меньший ride_id.',sql:'SELECT ride_id,fee FROM bike.rides ORDER BY fee DESC,ride_id LIMIT 3',ordered:true}
 ]},
 {id:'foundation',after:'joins',schemaPrefix:'stage.',title:'Второй рубеж · театр',
  description:'В stage.shows одна строка на показ, названия могут совпадать. В stage.sales одна строка на билет. Оплаченным считается билет с paid = true, даже при нулевой цене.',
  skills:['Зерно отчёта','Уникальные покупатели','Нулевые продажи','Сверка сумм'],tasks:[
   {id:'stage-demand',title:'Стабильный спрос',prompt:'Найди показы как минимум с двумя оплаченными билетами. Верни show_id и число таких билетов ticket_count.',sql:'SELECT show_id,COUNT(*) AS ticket_count FROM stage.sales WHERE paid GROUP BY show_id HAVING COUNT(*)>=2'},
   {id:'stage-revenue',title:'Кассовая ведомость',prompt:'Для каждого показа верни show_id, title и общую стоимость оплаченных билетов revenue. Если оплаты нет, покажи ноль. Одинаковые цены разных билетов суммируй отдельно.',sql:'SELECT s.show_id,s.title,COALESCE(SUM(t.price),0) AS revenue FROM stage.shows s LEFT JOIN stage.sales t ON s.show_id=t.show_id AND t.paid GROUP BY s.show_id,s.title'},
   {id:'stage-buyers',title:'Размер аудитории',prompt:'Для каждого показа, включая показы без оплат, верни show_id и число разных покупателей оплаченных билетов buyers.',sql:'SELECT s.show_id,COUNT(DISTINCT t.buyer_id) AS buyers FROM stage.shows s LEFT JOIN stage.sales t ON s.show_id=t.show_id AND t.paid GROUP BY s.show_id'},
   {id:'stage-empty',title:'Показы без оплат',prompt:'Верни show_id и title показов, на которые никто не оплатил билет. Неоплаченные брони не должны исключать показ из списка.',sql:'SELECT s.show_id,s.title FROM stage.shows s LEFT JOIN stage.sales t ON t.show_id=s.show_id AND t.paid WHERE t.sale_id IS NULL'},
   {id:'stage-loyal',title:'Зрители разных постановок',prompt:'Найди покупателей, оплативших билеты хотя бы на два разных показа. Выведи buyer_id, число разных показов shows_count и сумму всех их оплаченных билетов spent.',sql:'SELECT buyer_id,COUNT(DISTINCT show_id) AS shows_count,SUM(price) AS spent FROM stage.sales WHERE paid GROUP BY buyer_id HAVING COUNT(DISTINCT show_id)>=2'}
 ]},
 {id:'final',after:'product',schemaPrefix:'studio.',title:'Итоговая работа · студия',
  description:'В studio.members хранится дата регистрации каждого участника. В studio.visits одна строка на визит, visited_at — местное время начала. Подготовь четыре отчёта по имеющейся истории.',
  skills:['Календарные границы','Порядок событий','Накопление','Возврат когорт'],tasks:[
   {id:'studio-month',title:'Февральская нагрузка',prompt:'Для каждого участника, включая тех, кто не приходил, верни member_id и сумму минут за февраль 2026 года total_minutes. Без визитов верни 0. Относи визит к месяцу начала.',sql:"SELECT m.member_id,COALESCE(SUM(v.minutes),0) AS total_minutes FROM studio.members m LEFT JOIN studio.visits v ON v.member_id=m.member_id AND v.visited_at>='2026-02-01' AND v.visited_at<'2026-03-01' GROUP BY m.member_id"},
   {id:'studio-last',title:'Последний контакт',prompt:'Для каждого участника с визитами верни member_id, visit_id и minutes последнего визита. Если время совпадает, выбери больший visit_id.',sql:'WITH r AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY member_id ORDER BY visited_at DESC,visit_id DESC) AS rn FROM studio.visits) SELECT member_id,visit_id,minutes FROM r WHERE rn=1'},
   {id:'studio-running',title:'Личный баланс времени',prompt:'Для каждого визита верни visit_id и сколько минут участник суммарно провёл в студии к концу этого визита (running_minutes). Обрабатывай визиты по времени начала, при равенстве по возрастанию visit_id.',sql:'SELECT visit_id,SUM(minutes) OVER(PARTITION BY member_id ORDER BY visited_at,visit_id ROWS UNBOUNDED PRECEDING) AS running_minutes FROM studio.visits'},
   {id:'studio-return',title:'Возврат через месяц',prompt:'Покажи дату начала месяца регистрации cohort, число зарегистрированных members_count и число разных участников с визитом в следующем календарном месяце returned. Включи все когорты, даже без возвратов. Используй только наблюдаемые визиты.',sql:"SELECT DATE_TRUNC('month',m.joined)::date AS cohort,COUNT(DISTINCT m.member_id) AS members_count,COUNT(DISTINCT v.member_id) AS returned FROM studio.members m LEFT JOIN studio.visits v ON m.member_id=v.member_id AND DATE_TRUNC('month',v.visited_at)=DATE_TRUNC('month',m.joined)+INTERVAL '1 month' GROUP BY 1"}
 ]}
];
