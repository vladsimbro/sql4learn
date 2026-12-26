// Further original analytical SQL lessons for the existing nine-module course.
export const advancedAdditions=[
  {
    "module": "joins",
    "after": "logical-order",
    "id": "set-union",
    "lesson": {
      "id": "set-union",
      "title": "UNION и UNION ALL: складываем результаты",
      "lead": "Иногда данные лежат в разных источниках, но нужны в одном списке.",
      "theory": [
        "UNION объединяет строки двух SELECT в одну таблицу и удаляет полностью одинаковые строки. UNION ALL тоже складывает результаты, но сохраняет все повторения. Оба оператора работают по позиции столбцов: число столбцов должно совпадать, а типы на одинаковых позициях должны быть совместимы.",
        "Например, список городов клиентов и магазинов можно собрать в одну колонку. UNION вернёт уникальные города, а UNION ALL оставит повторения — это важно, если мы хотим считать частоту упоминания города в обоих справочниках.",
        "ORDER BY для всего объединённого результата пишется в конце после обоих SELECT. Не полагайся на случайный порядок выдачи. Название выходного столбца обычно определяется первым SELECT, поэтому задавай понятный псевдоним именно там."
      ],
      "example": "SELECT city FROM customers\nUNION\nSELECT city FROM stores;",
      "quiz": {
        "question": "В одном списке городов два раза есть Тула, в другом один раз. Сколько строк с Тулой дадут UNION и UNION ALL соответственно?",
        "choices": [
          "1 и 3",
          "2 и 3",
          "1 и 2"
        ],
        "correct": 0,
        "why": "UNION удаляет все повторы в общем результате. UNION ALL сохраняет каждое вхождение из обеих выборок."
      },
      "tasks": [
        {
          "id": "set-1",
          "title": "Список для оповещения",
          "prompt": "Для московских покупателей и московских курьеров подготовь единый столбец person_name. Повторы имён убери независимо от роли.",
          "sql": "SELECT customer_name AS person_name FROM customers WHERE city='Москва' UNION SELECT courier_name FROM couriers WHERE city='Москва';",
          "ordered": false
        },
        {
          "id": "set-2",
          "title": "География без потери повторов",
          "prompt": "Отчёт для проверки качества должен включать каждое упоминание города из справочника клиентов и магазинов, сохраняя повторы. Выведи столбец city.",
          "sql": "SELECT city FROM customers UNION ALL SELECT city FROM stores;",
          "ordered": false
        },
        {
          "id": "set-3",
          "title": "Общий список названий",
          "prompt": "Для проверки совпадений собери имена всех покупателей и курьеров в столбец person_name. Каждое имя должно встретиться ровно один раз.",
          "sql": "SELECT customer_name AS person_name FROM customers UNION SELECT courier_name AS person_name FROM couriers;",
          "ordered": false
        }
      ],
      "insight": "UNION — вертикальное объединение одинаковых по смыслу колонок; JOIN — горизонтальное сопоставление связанных строк. Не путай их."
    },
    "guide": {
      "requires": [
        "logical-order"
      ],
      "goal": "Правильно объединять SELECT с сохранением или удалением дубликатов.",
      "predict": "Сколько раз останется город «Москва», если он есть по три раза в двух источниках: UNION vs UNION ALL?",
      "pitfall": "UNION по умолчанию убирает дубли — это может уничтожить полезные события.",
      "check": "Чем соединение SELECT через UNION отличается от соединения таблиц через JOIN?"
    }
  },
  {
    "module": "joins",
    "after": "set-union",
    "id": "set-compare",
    "lesson": {
      "id": "set-compare",
      "title": "INTERSECT и EXCEPT: сравниваем множества",
      "lead": "Найди общие и отсутствующие элементы без ручного перебора.",
      "theory": [
        "INTERSECT оставляет строки, встречающиеся в обоих результатах SELECT; EXCEPT оставляет строки первого SELECT, отсутствующие во втором. По умолчанию оба оператора удаляют повторы. В отличие от JOIN они сравнивают целые строки одинаковой формы.",
        "Задай направление разности явно: «все магазины минус магазины с доставленными заказами» — это поиск магазинов без доставок; перестановка частей поменяет бизнес-ответ. INTERSECT удобно проверять, если сущность встречается в двух независимых наборах.",
        "В этих операциях NULL требует внимания: сравнение строк для удаления повторов и пересечения рассматривает NULL как совпадающее с NULL в соответствующих позициях. Это не то же самое, что условие x = NULL внутри WHERE."
      ],
      "example": "SELECT store_id FROM orders WHERE status='delivered'\nINTERSECT\nSELECT store_id FROM orders WHERE status='cancelled';",
      "quiz": {
        "question": "В A есть магазины 1, 2, 3. В B есть 2, 4. Что останется после A EXCEPT B?",
        "choices": [
          "1 и 3",
          "2",
          "4"
        ],
        "correct": 0,
        "why": "От первого набора вычитаем совпадения со вторым. Номер 4 не входил в первый набор."
      },
      "tasks": [
        {
          "id": "set-4",
          "title": "Магазины с заказами в пути",
          "prompt": "Найди store_id магазинов, где есть и доставленные заказы (delivered), и заказы в пути (in_transit). Каждый магазин покажи один раз.",
          "sql": "SELECT store_id FROM orders WHERE status='delivered' INTERSECT SELECT store_id FROM orders WHERE status='in_transit';",
          "ordered": false
        },
        {
          "id": "set-5",
          "title": "Магазины без доставок",
          "prompt": "Из списка всех магазинов выдели те, у которых пока ни одного доставленного заказа. Покажи store_id без повторов.",
          "sql": "SELECT store_id FROM stores EXCEPT SELECT store_id FROM orders WHERE status='delivered';",
          "ordered": false
        },
        {
          "id": "set-6",
          "title": "Клиенты с двумя типами заказов",
          "prompt": "Найди покупателей, у которых встречались и завершённые доставки, и отмены. Верни customer_id без повторов.",
          "sql": "SELECT customer_id FROM orders WHERE status='delivered' INTERSECT SELECT customer_id FROM orders WHERE status='cancelled';",
          "ordered": false
        }
      ],
      "insight": "Сравни список всех магазинов со списком магазинов, у которых есть заказы. Разность в одном направлении покажет пустые магазины, а в обратном поможет заметить ссылки на неизвестные магазины."
    },
    "guide": {
      "requires": [
        "set-union"
      ],
      "goal": "Находить общие и отсутствующие строки в двух результирующих множествах.",
      "predict": "Какие магазины попадут в пересечение? Что изменится, если из полного списка магазинов вычесть магазины с доставками?",
      "pitfall": "EXCEPT не симметричен: A EXCEPT B и B EXCEPT A означают разное.",
      "check": "Объясни, когда использовать INTERSECT для общего множества, а когда UNION для объединения."
    }
  },
  {
    "module": "cte",
    "after": "exists",
    "id": "not-exists-null",
    "lesson": {
      "id": "not-exists-null",
      "title": "NOT EXISTS, NOT IN и ловушка NULL",
      "lead": "Отрицание связи должно работать даже при отсутствующих значениях.",
      "theory": [
        "NOT EXISTS проверяет, что для текущей строки не существует ни одной подходящей записи в подзапросе. Например, можно отобрать магазины, у которых вообще нет заказов. Как только у магазина появится один заказ, он перестанет удовлетворять условию.",
        "Проверь 3 NOT IN (1, 2, NULL). Число 3 отличается от 1 и 2. Но неизвестно, отличается ли оно от пропущенного значения. Итог UNKNOWN не проходит WHERE. У NOT EXISTS такой проблемы с чужим пропуском нет.",
        "Когда проверяешь отсутствие связанных записей, NOT EXISTS часто выражает бизнес-смысл яснее и безопаснее. LEFT JOIN ... IS NULL тоже подходит, но важно проверять непустой ключ справа, а не произвольное поле."
      ],
      "example": "SELECT c.courier_id FROM couriers c\nWHERE NOT EXISTS (\n SELECT 1 FROM orders o\n WHERE o.courier_id=c.courier_id\n);",
      "quiz": {
        "question": "Почему NOT IN (SELECT courier_id FROM orders) опасен при NULL в courier_id?",
        "choices": [
          "NULL может сделать итог проверки UNKNOWN",
          "NULL автоматически пропускается",
          "NOT IN превратится в INNER JOIN"
        ],
        "correct": 0,
        "why": "SQL использует трёхзначную логику; NULL в списке может разрушить ожидаемую проверку отсутствия."
      },
      "tasks": [
        {
          "id": "anti-1",
          "title": "Свободные курьеры",
          "prompt": "Верни courier_id курьеров, которым не назначено ни одного заказа в пути (in_transit). Сохрани и тех, кто никогда не получал заказов.",
          "sql": "SELECT c.courier_id FROM couriers c WHERE NOT EXISTS(SELECT 1 FROM orders o WHERE o.courier_id=c.courier_id AND o.status='in_transit');",
          "ordered": false
        },
        {
          "id": "anti-2",
          "title": "Магазины без истории",
          "prompt": "Найди магазины, у которых ещё нет ни одного заказа. Выведи store_id.",
          "sql": "SELECT s.store_id FROM stores s WHERE NOT EXISTS(SELECT 1 FROM orders o WHERE o.store_id=s.store_id);",
          "ordered": false
        },
        {
          "id": "anti-3",
          "title": "Клиенты без отмен",
          "prompt": "Найди покупателей, у которых ещё не было отменённых заказов. Выведи customer_id.",
          "sql": "SELECT c.customer_id FROM customers c WHERE NOT EXISTS(SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='cancelled');",
          "ordered": false
        }
      ],
      "insight": "Отрицание должно работать на новых данных с пустыми значениями; иначе отчёт «без активности» может тихо опустеть."
    },
    "guide": {
      "requires": [
        "exists"
      ],
      "goal": "Использовать NOT EXISTS для проверки отсутствия связанных записей и объяснять ловушку NULL.",
      "predict": "У курьера номер 3. Пройдёт ли он проверку 3 NOT IN (1, 2, NULL) в WHERE?",
      "pitfall": "NOT IN с NULL в подзапросе может не вернуть вообще ни одной ненулевой строки.",
      "check": "Чем NOT EXISTS отличается от NOT IN на значениях с NULL?"
    }
  },
  {
    "module": "windows",
    "after": "lag",
    "id": "window-lead",
    "lesson": {
      "id": "window-lead",
      "title": "LEAD: что будет следующим",
      "lead": "История нужна не только для прошлого, но и для будущего события.",
      "theory": [
        "LEAD(expression) похож на LAG, но берёт значение следующей строки в порядке окна. У последней строки группы нет следующего события, поэтому результат обычно NULL. Не путай с просмотром будущего в реальном времени: речь только о следующих записях уже имеющегося журнала.",
        "PARTITION BY customer_id держит историю каждого клиента отдельно; ORDER BY ordered_at,order_id определяет воспроизводимый порядок. Если убрать разбиение, «следующий заказ» может принадлежать другому человеку.",
        "Можно вычесть текущее время из времени следующего заказа и получить интервал ожидания. Сначала проверь, что сортировка отражает реальные бизнес-события и что временные поля достаточно точны для определения последовательности."
      ],
      "example": "SELECT customer_id,order_id,\n LEAD(ordered_at) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id) AS next_order_at\nFROM orders;",
      "quiz": {
        "question": "Что вернёт LEAD для последней строки истории клиента?",
        "choices": [
          "Обычно NULL",
          "Первый заказ того же клиента",
          "Число заказов"
        ],
        "correct": 0,
        "why": "Для последней строки нет следующего события в рамках её PARTITION BY."
      },
      "tasks": [
        {
          "id": "lead-1",
          "title": "Следующий заказ магазина",
          "prompt": "Для каждого заказа выведи store_id, order_id и номер следующего заказа того же магазина next_id. Иди по времени оформления, затем по номеру. Для последнего верни NULL.",
          "sql": "SELECT store_id,order_id,LEAD(order_id) OVER(PARTITION BY store_id ORDER BY ordered_at,order_id) AS next_id FROM orders;",
          "ordered": false
        },
        {
          "id": "lead-2",
          "title": "Что заказали после",
          "prompt": "Для каждого заказа верни order_id, customer_id и сумму следующего заказа того же покупателя next_amount. Иди по ordered_at, затем order_id по возрастанию. Для последнего верни NULL.",
          "sql": "SELECT order_id,customer_id,LEAD(amount) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id) AS next_amount FROM orders;",
          "ordered": false
        },
        {
          "id": "lead-3",
          "title": "Ожидание до следующего заказа",
          "prompt": "Вычисли время до следующего заказа того же покупателя в порядке ordered_at, затем order_id по возрастанию. Верни order_id и интервал until_next. Для последнего оставь NULL.",
          "sql": "SELECT order_id,LEAD(ordered_at) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id)-ordered_at AS until_next FROM orders;",
          "ordered": false
        }
      ],
      "insight": "LEAD без детерминированного ORDER BY может сравнивать события в неправильном порядке."
    },
    "guide": {
      "requires": [
        "lag"
      ],
      "goal": "Выбирать следующее событие внутри истории одной сущности и считать интервал.",
      "predict": "Какую дату покажет LEAD для последней покупки клиента?",
      "pitfall": "Нельзя считать следующие события без упорядоченного временного ключа.",
      "check": "Чем LEAD отличается от LAG и почему оба требуют ORDER BY?"
    }
  },
  {
    "module": "windows",
    "after": "running",
    "id": "window-moving",
    "lesson": {
      "id": "window-moving",
      "title": "Скользящие расчёты и рамки окна",
      "lead": "Рамка позволяет анализировать не всю историю, а последние несколько событий.",
      "theory": [
        "Обычная накопительная сумма смотрит от начала истории до текущей строки. Для скользящего показателя рамка ограничивает, сколько соседних событий входит в расчёт. ROWS BETWEEN 2 PRECEDING AND CURRENT ROW означает текущую строку и две предыдущие — всего не более трёх строк.",
        "AVG(amount) OVER(...) даст средний чек последних трёх событий, причём на первой и второй строке использует только доступные строки. PARTITION BY store_id создаёт независимые истории для магазинов: соседний заказ другого магазина не должен попадать в расчёт.",
        "ROWS — это количество строк, а не количество календарных дней. Три последних заказа не равны заказам за последние три дня. Для временного скользящего окна потребуется другая рамка или календарная модель; не выдавай одно определение метрики за другое."
      ],
      "example": "SELECT order_id,\n AVG(amount) OVER(ORDER BY ordered_at,order_id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS last_three_avg\nFROM orders;",
      "quiz": {
        "question": "Суммы по порядку равны 10, 20, 40, 80. Какую сумму даст ROWS BETWEEN 2 PRECEDING AND CURRENT ROW на последней строке?",
        "choices": [
          "140",
          "120",
          "150"
        ],
        "correct": 0,
        "why": "К текущим 80 добавляем две предыдущие суммы 40 и 20. Первая строка уже за пределами рамки."
      },
      "tasks": [
        {
          "id": "moving-1",
          "title": "Скользящая сумма доставок",
          "prompt": "Для каждой доставки верни order_id и сумму rolling_total по текущему и двум предыдущим доставленным заказам компании. Иди по ordered_at, затем order_id, в начале бери доступную часть.",
          "sql": "SELECT order_id,SUM(amount) OVER(ORDER BY ordered_at,order_id ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS rolling_total FROM orders WHERE status='delivered';",
          "ordered": false
        },
        {
          "id": "moving-2",
          "title": "Сумма двух заказов магазина",
          "prompt": "Для каждого заказа сложи его сумму с суммой предыдущего заказа магазина по ordered_at, затем order_id по возрастанию. Для первого бери только его сумму. Верни order_id, store_id и last_two_total.",
          "sql": "SELECT order_id,store_id,SUM(amount) OVER(PARTITION BY store_id ORDER BY ordered_at,order_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS last_two_total FROM orders;",
          "ordered": false
        },
        {
          "id": "moving-3",
          "title": "Средний чек последних двух покупок",
          "prompt": "Для каждого заказа вычисли среднюю сумму этого и предыдущего заказа клиента. Иди по ordered_at, затем order_id по возрастанию. У первого среднее равно его сумме. Верни order_id, customer_id и two_order_avg.",
          "sql": "SELECT order_id,customer_id,AVG(amount) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) AS two_order_avg FROM orders;",
          "ordered": false
        }
      ],
      "insight": "Скользящая средняя по строкам может отличаться от среднего за N дней: не путай число событий и продолжительность периода."
    },
    "guide": {
      "requires": [
        "running"
      ],
      "goal": "Считать скользящие суммы и средние с явной рамкой ROWS.",
      "predict": "Для первого заказа скользящая средняя по трём строкам берёт одну, две или три строки?",
      "pitfall": "Рамка по ROWS не означает календарные дни; это записи в заданном порядке.",
      "check": "Чем скользящая сумма двух заказов отличается от накопительной с начала истории?"
    }
  },
  {
    "module": "windows",
    "after": "window-moving",
    "id": "window-first-last",
    "lesson": {
      "id": "window-first-last",
      "title": "FIRST_VALUE и LAST_VALUE: крайние события",
      "lead": "Иногда нужно сопоставить каждую запись с началом или концом истории.",
      "theory": [
        "FIRST_VALUE(amount) берёт значение из первой строки окна в заданном порядке, но сохраняет все исходные строки. Например, можно показать для каждого заказа сумму самой первой покупки этого клиента — и рядом его текущую сумму.",
        "LAST_VALUE кажется симметричным, но здесь есть ловушка: рамка окна по умолчанию обычно заканчивается текущей строкой (или текущей группой одинаковых ключей). Поэтому LAST_VALUE без явной рамки часто возвращает текущее, а не последнее значение всей истории.",
        "Чтобы обратиться именно к последнему событию во всей группе, укажи ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING вместе с детерминированным ORDER BY. Ещё раз проверь: речь идёт о последней строке по времени, а не о максимальной сумме."
      ],
      "example": "SELECT order_id,customer_id,\n FIRST_VALUE(amount) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id) AS first_amount\nFROM orders;",
      "quiz": {
        "question": "Почему LAST_VALUE без явной рамки может показать текущую сумму?",
        "choices": [
          "Рамка по умолчанию часто заканчивается текущей строкой",
          "LAST_VALUE всегда равен MAX",
          "SQL не поддерживает LAST_VALUE"
        ],
        "correct": 0,
        "why": "Последнее значение берётся внутри оконной рамки; границы нужно задавать сознательно."
      },
      "tasks": [
        {
          "id": "first-1",
          "title": "Открытие магазина",
          "prompt": "По каждому заказу покажи order_id, store_id и номер самого раннего заказа этого магазина first_id. При одинаковом времени выбери меньший номер.",
          "sql": "SELECT order_id,store_id,FIRST_VALUE(order_id) OVER(PARTITION BY store_id ORDER BY ordered_at,order_id) AS first_id FROM orders;",
          "ordered": false
        },
        {
          "id": "first-2",
          "title": "Первый статус в истории",
          "prompt": "Для каждого заказа верни order_id и статус самого раннего заказа его покупателя first_status. При равном времени первым считай меньший order_id.",
          "sql": "SELECT order_id,FIRST_VALUE(status) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id) AS first_status FROM orders;",
          "ordered": false
        },
        {
          "id": "first-3",
          "title": "Сумма последнего заказа клиента",
          "prompt": "Верни order_id, customer_id и сумму последнего заказа покупателя last_amount напротив каждого его заказа. При равном времени последним считай больший order_id. Учитывай всю историю.",
          "sql": "SELECT order_id,customer_id,LAST_VALUE(amount) OVER(PARTITION BY customer_id ORDER BY ordered_at,order_id ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS last_amount FROM orders;",
          "ordered": false
        }
      ],
      "insight": "В истории из сумм 100, 400 и 200 последнее значение равно 200, максимальное равно 400. Для LAST_VALUE важны и порядок, и правая граница рамки."
    },
    "guide": {
      "requires": [
        "window-moving"
      ],
      "goal": "Получать крайние значения окна с правильными границами рамки.",
      "predict": "Почему LAST_VALUE без UNBOUNDED FOLLOWING часто возвращает значение текущей строки?",
      "pitfall": "Не заменяй первый заказ минимальной суммой: самый ранний чек может быть самым дорогим.",
      "check": "Как гарантировать, что LAST_VALUE берёт всю историю клиента?"
    }
  }
];
