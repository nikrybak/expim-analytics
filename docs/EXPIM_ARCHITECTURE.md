# EXPIM — Архитектура и эксплуатация системы управленческой аналитики

Документ покрывает **Задание №1** (архитектура и структура данных), **Задание №2** (запуск прототипа, SQL-отчётность, тесты) и **Задание №3** (развитие и эксплуатация).

Реализация встроена в существующую кодовую базу (`TypeScript`, `Node.js >= 22.18`, нулевые runtime-зависимости, встроенные `node:sqlite`, `node:http`, `node:test`) с сохранением её архитектурных слоёв: чистый домен → репозитории → сервисы → адаптеры маркетплейсов → HTTP UI.

---

## Задание №1. Архитектура и структура данных

### 1. Архитектурная схема

```mermaid
flowchart LR
  subgraph External["Внешние источники"]
    WB["Wildberries API\n(уже реализован: src/wb/)"]
    OZ["Ozon Seller API\n(адаптер по тому же контракту)"]
    ERP["Закупки / 1С / CSV\n(уже реализован: src/stockFile/)"]
  end

  subgraph Ingestion["Слой интеграции и нормализации"]
    GATE["ApiGate + RetryPolicy\n(rate-limit, 429, backoff)"]
    MAP["MarketplaceMapper\n(external_id → internal product_id)"]
    SYNC["Scheduler + Watermarks\n(инкрементальный синк + ретроспективное окно)"]
  end

  subgraph Core["Ядро учёта (src/analytics/)"]
    DB[("SQLite / PostgreSQL\nledger-таблицы")]
    FIFO["Pure FIFO Engine\n(domain/fifo.ts)"]
    SVC["AnalyticsService\n(транзакционный пересчёт)"]
  end

  subgraph Consumers["Потребители и будущие модули"]
    UI["Управленческий дашборд\n(HTTP UI + REST API)"]
    FIN["Финансовая отчётность\n(P&L / ДДС)"]
    AUTO["Автоматизация\n(репрайсинг, автозаказ)"]
    AI["ИИ-ассистенты\n(read-only SQL / API tools)"]
  end

  WB & OZ --> GATE --> MAP --> SYNC --> DB
  ERP --> SYNC
  DB <--> SVC
  FIFO <--> SVC
  SVC --> UI
  DB -. "единые таблицы / витрины" .-> FIN & AUTO & AI
```

### 2. Схема данных (ERD)

```mermaid
erDiagram
  products ||--o{ marketplace_listings : "маппинг ID на МП"
  products ||--o{ receipts : "партии закупок"
  products ||--o{ sales : "продажи"
  sales ||--|| sale_expenses : "комиссия / логистика / реклама"
  sales ||--o{ fifo_allocations : "списание себестоимости"
  receipts ||--o{ fifo_allocations : "расход партии"

  products {
    INTEGER id PK
    TEXT sku UK
    TEXT name
  }
  marketplace_listings {
    INTEGER id PK
    INTEGER product_id FK
    TEXT marketplace "ozon | wb"
    TEXT external_id "nmId/chrtId или product_id/offer_id"
  }
  receipts {
    INTEGER id PK
    INTEGER product_id FK
    TEXT receipt_date
    INTEGER quantity
    REAL unit_cost
  }
  sales {
    INTEGER id PK
    INTEGER product_id FK
    TEXT marketplace
    TEXT sale_date
    INTEGER quantity
    REAL unit_price
  }
  sale_expenses {
    INTEGER sale_id PK,FK
    REAL commission
    REAL logistics
    REAL ads
  }
  fifo_allocations {
    INTEGER id PK
    INTEGER sale_id FK
    INTEGER receipt_id FK
    INTEGER quantity
    REAL unit_cost
    REAL total_cost
  }
```

> В продакшен-контуре (PostgreSQL) к этой же схеме без ломки существующих таблиц добавляются:
>
> - `raw_marketplace_events (marketplace, external_event_id UK, payload_json, period_date, synced_at)` — сырой слой для идемпотентности и пересчёта задним числом;
> - `returns (id, sale_id FK, return_date, quantity, restockable, logistics_cost)` — возвраты (с возвратом в исходную FIFO-партию или списанием в брак);
> - `sync_watermarks (marketplace, stream, cursor, updated_at)` — курсоры выгрузок.

Полный рабочий DDL находится в [`src/analytics/repository/schema.ts`](../src/analytics/repository/schema.ts).

### 3. Обоснование ключевых технических решений

- **Единый внутренний каталог (`products`) + таблица маппинга (`marketplace_listings`)**: один товар получает один `product_id`, а разные идентификаторы Ozon (`offer_id`/`sku`) и WB (`nmId`/`chrtId`/`barcode`) живут в `marketplace_listings` с уникальным ключом `(marketplace, external_id)`. Это полностью изолирует учёт от специфики площадок.
- **Разделение первичных событий (`receipts`, `sales`, `sale_expenses`) и производного слоя (`fifo_allocations`)**:
  - При обновлении данных задним числом (новая поставка, корректировка комиссии, возврат) пересчитывается только `fifo_allocations` в одной транзакции.
  - Вся детализация «из каких партий сложилась себестоимость конкретной продажи» хранится явно и проверяется простым SQL `JOIN`.
- **Чистый домен FIFO (`src/analytics/domain/fifo.ts`)**: детерминированная функция без I/O — легко тестируется, переиспользуется и в реальном времени, и в батч-пересчётах.
- **Интеграция Ozon и WB через единый паттерн адаптеров**: в базе уже есть боевой клиент WB (`src/wb/`: `ApiGate`, `RetryPolicy`, `WbHttpClient`, `WbContentApi`, `WbMarketplaceApi`). Адаптер Ozon подключается по тем же принципам (отдельный `ApiGate` под лимиты Ozon, свой маппер DTO → общие доменные события `SaleEvent` / `ExpenseEvent` / `ReturnEvent`).
- **Расширяемость без переработки основы**: новые модули (автозаказ, ДДС, ИИ-агенты) подключаются поверх `AnalyticsService` / read-only витрин БД и шины доменных событий (`ReceiptRecorded`, `SaleImported`, `FifoRecalculated`), не меняя ядро товарного учёта.

---

## Задание №2. Прототип, SQL-отчётность и тесты

### Запуск локально (0 внешних зависимостей, Node.js >= 22.18)

```bash
npm run analytics
```

Откроется сервер на `http://localhost:8380` (если порт занят — автоматически выберет следующий свободный). При первом старте создаётся `./data/analytics.sqlite` с тестовыми данными EXPIM.

### Ключевой SQL-запрос отчётности (исполняется в SQLite)

Файл [`src/analytics/repository/schema.ts`](../src/analytics/repository/schema.ts) (`REPORT_BY_PRODUCT_SQL`):

```sql
WITH sale_cogs AS (
  SELECT sale_id, SUM(total_cost) AS cogs
  FROM fifo_allocations
  GROUP BY sale_id
)
SELECT
  p.id AS product_id,
  p.name AS product_name,
  COALESCE(SUM(s.quantity), 0) AS sold_quantity,
  COALESCE(SUM(s.quantity * s.unit_price), 0) AS revenue,
  COALESCE(SUM(COALESCE(sc.cogs, 0)), 0) AS cogs,
  COALESCE(SUM(COALESCE(e.commission, 0)), 0) AS commission,
  COALESCE(SUM(COALESCE(e.logistics, 0)), 0) AS logistics,
  COALESCE(SUM(COALESCE(e.ads, 0)), 0) AS ads
FROM sales s
JOIN products p ON p.id = s.product_id
LEFT JOIN sale_cogs sc ON sc.sale_id = s.id
LEFT JOIN sale_expenses e ON e.sale_id = s.id
WHERE (? IS NULL OR s.sale_date >= ?)
  AND (? IS NULL OR s.sale_date <= ?)
GROUP BY p.id, p.name
ORDER BY (revenue - cogs - commission - logistics - ads) DESC, p.id ASC;
```

### Автоматические тесты

```bash
npm test
npm run coverage
```

В [`tests/analytics.test.ts`](../tests/analytics.test.ts) покрыты:

- расчёт FIFO со сплитом одной продажи по двум партиям;
- точный расчёт выручки (6 900 ₽), FIFO (4 000 ₽), расходов (1 290 ₽), прибыли (1 610 ₽), маржи (23,33%) и остатков (4 шт. / 2 800 ₽) на данных EXPIM;
- фильтрация по периоду с сохранением корректного FIFO-списания предыдущих дат;
- добавление поступления и продажи с автопересчётом и откатом транзакции при нехватке остатка;
- HTTP API (`/health`, `/`, `/api/report`, `/api/receipts`, `/api/sales`, `/api/reset`).

---

## Задание №3. Развитие системы и эксплуатация

### 1. Интеграции (Ozon и Wildberries)

- **Автоматическое получение данных**: планировщик (`Scheduler`, уже есть в `src/services/scheduler.ts`) запускает независимые воркеры по каждому маркетплейсу и потоку (заказы/продажи, фин. отчёты, реклама, возвраты). Запросы проходят через `ApiGate` и `RetryPolicy` (учёт `429` и квот).
- **Идемпотентность при повторах**: каждая внешняя операция имеет детерминированный ключ `(marketplace, external_event_id)` и `payload_hash`. Запись делается через `INSERT ... ON CONFLICT DO UPDATE WHERE payload_hash <> EXCLUDED.payload_hash` — повторная выгрузка не создаёт дублей.
- **Изменения задним числом**: помимо инкрементального синка (последние 1–2 часа), раз в сутки гоняется ретроспективное окно (например, последние 14–30 дней, для WB — после закрытия недельного фин. отчёта). Если строка изменилась, обновляется первичный слой и запускается транзакционный пересчёт FIFO с минимальной затронутой даты по затронутым `product_id`.
- **Контроль полноты**:
  - сверка контрольных сумм (выручка и кол-во штук за день/неделю) с итоговым финансовым отчётом маркетплейса;
  - мониторинг разрыва `watermark` (если синк не обновлялся > N часов — алерт);
  - карантин несопоставленных `external_id` (товар без маппинга в `marketplace_listings` не теряется, а попадает в очередь разбора).

### 2. Производительность (отчёт 40 сек → < 1–2 сек)

1. **Диагностика**: `EXPLAIN (ANALYZE, BUFFERS)` на медленных запросах, профилирование (SQL vs пересчёт FIFO в приложении vs сериализация/N+1).
2. **Убрать FIFO из времени чтения**: `fifo_allocations` материализуется при записи/синке, а не пересчитывается на каждый GET отчёта.
3. **Индексы и партиционирование**: составные индексы `(sale_date, product_id, marketplace)`, партиционирование `sales` и `fifo_allocations` по месяцам.
4. **Предагрегированные витрины (materialized views / daily rollups)**: таблица `daily_product_metrics (date, product_id, marketplace, qty, revenue, cogs, commission, logistics, ads)` — дашборд за год читает тысячи строк вместо миллионов, а детализация по операциям подгружается лениво (pagination / drill-down).
5. **Кеширование**: кеш отчётов по ключу `(from, to, data_version)` с инвалидацией только при новом синке или записи операции.

### 3. Стабильность и достоверность финансовых данных

- **Тестирование**: unit-тесты чистого FIFO-ядра, интеграционные тесты на реальной БД (миграции + SQL-отчёты), golden-dataset тесты (эталонный набор операций с заранее сверенными суммами).
- **CI/CD гейт**: `format:check` → `lint` → `typecheck` → `coverage` (≥90% lines, ≥85% branches) → проверка миграций (up/down на чистой БД).
- **Обновление и откат**: expand-contract миграции БД (обратно совместимые схемы, без destructive `DROP COLUMN` в том же релизе), blue-green / rolling деплой, автоматический бэкап БД перед миграцией, быстрый rollback образа приложения.
- **Защита от некорректных фин. показателей после релиза**:
  - инварианты на уровне БД и пересчёта: `SUM(fifo_allocations.quantity) = SUM(sales.quantity)`, остаток ≥ 0, `revenue - cogs - expenses = profit`;
  - shadow-сверка (canary) на копии продовых данных за прошлый закрытый период: расхождение > 0.01 ₽ блокирует выкладку.

### 4. Работа с ИИ

- **Инструменты**: AI-агент использовался для изучения существующей кодовой базы, проектирования модулей `src/analytics/*`, генерации SQL-запросов, UI дашборда и автотестов.
- **Организация**: жёсткие рамки — следовать архитектуре базового проекта (нулевые runtime-зависимости, `node:sqlite`, чистый домен, строгий TypeScript, без дублирования и «воды»).
- **Самостоятельные решения**: выбор материализации `fifo_allocations` в SQLite ради честных SQL-отчётов и корректного пересчёта при ретроспективных правках; сохранение 100% совместимости с существующим WB-модулем и его 137 тестами.
- **Контроль и исправления**: ручная сверка всех чисел на тестовом датасете EXPIM (в частности сплит продажи 05.12 на 1×800 ₽ + 1×1000 ₽ = 1 800 ₽ и фильтрация периода с сохранением расхода партий предыдущих дат), проверка отката транзакции при нехватке остатка и прогон полного `npm run coverage`.

### 5. Самостоятельная постановка задач (улучшения сверх ТЗ)

1. **Учёт возвратов, отмен и брака (Returns & Reverse Logistics)**: на маркетплейсах доля возвратов достигает 10–40%. Без учёта обратной логистики и разделения «вернулся на склад в партию / списан в утиль» реальная прибыль системно завышается.
2. **Нераспределённые (косвенные) расходы**: хранение на складах МП, приёмка, платная утилизация, штрафы, самовыкупы, налоги (УСН 6% / 15%, НДС). Нужен слой распределения по SKU (по доле выручки/объёма) для перехода от маржинальной к реальной чистой прибыли.
3. **Контроль «товар в пути» и прогноз оборачиваемости (Out-of-Stock alert)**: разделение остатков на _собственный склад / в пути на МП / на складе МП_ + расчёт дней до обнуления (`stock / avg_daily_sales`) напрямую предотвращает потерю выручки и падение карточек в выдаче.
4. **Защита от отрицательных остатков при рассинхроне API (Suspense / Draft lots)**: в реальной работе продажа из API часто приходит раньше, чем менеджер занёс накладную закупки. Вместо блокировки импорта нужна пометка `unallocated_cogs` с алертом собственнику и автопересчётом после внесения прихода.
