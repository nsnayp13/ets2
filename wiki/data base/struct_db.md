# Структура базы данных

## Общая информация

**СУБД:** PostgreSQL  
**ORM:** MikroORM  
**Архитектура:** Многосхемная база данных

## Схемы базы данных

База данных разделена на несколько схем для логической организации данных:

- **`mngr`** - Управление (пользователи, отделы, права доступа)
- **`cstmr`** - Клиенты (компании, клиенты, аккаунты, контакты)
- **`ordr`** - Заказы (заказы, позиции заказов, корзины)
- **`prdt`** - Продукты (товары, предложения, цены)
- **`loyalty`** - Программа лояльности (награды, продукты, заказы)
- **`bonus`** - Бонусная программа (персоны, награды, выводы)

## Основные сущности

### 1. Управление (mngr)

#### User (Пользователь)

**Таблица:** `mngr.user`

**Основные поля:**

- `id` - ID пользователя
- `name`, `secondName`, `lastName` - ФИО
- `email` - Email
- `phoneWork` - Рабочий телефон
- `active` - Активен ли пользователь
- `bitrixId` - ID в Bitrix24
- `position` - Должность
- `showInListManager`, `showInMonitor`, `showInContacts` - Флаги видимости

**Связи:**

- `section` (ManyToOne) → SectionEntity - Отдел
- `department` (ManyToOne) → DepartmentEntity - Подразделение
- `account` (ManyToOne) → AccountEntity - Аккаунт клиента
- `departmentsHead` (OneToMany) → SectionEntity - Отделы, где является руководителем
- `calls` (OneToMany) → CallEntity - Звонки

#### Section (Отдел)

**Таблица:** `mngr.section`

**Основные поля:**

- `id` - ID отдела
- `name` - Название отдела

**Связи:**

- `userHead` (ManyToOne) → UserEntity - Руководитель отдела

#### Department (Подразделение)

**Таблица:** `mngr.department`

**Основные поля:**

- `id` - ID подразделения
- `title` - Название
- `code1c` - Код в 1С
- `warehouse` (ManyToOne) → WarehouseEntity - Склад

### 2. Клиенты (cstmr)

#### Company (Компания)

**Таблица:** `cstmr.company`

**Основные поля:**

- `id` - ID компании
- `name` - Название компании
- `code1c` - Код в 1С
- `active` - Активна ли компания
- `dateCreate` - Дата создания

**Связи:**

- `client` (OneToMany) → ClientEntity - Клиенты компании
- `loyalty` (OneToOne) → LoyaltyEntity - Программа лояльности

#### Client (Клиент / Подразделение компании)

**Таблица:** `cstmr.company_department`

**Основные поля:**

- `id` - ID клиента
- `potential` - Потенциал клиента
- `description` - Описание
- `completless` - Флаг неполноты данных
- `statusBrakComment` - Комментарий к статусу брака
- `bitrix` (jsonb) - Данные интеграции с Bitrix24
- `createdAt` - Дата создания

**Связи:**

- `company` (ManyToOne) → CompanyEntity - Компания
- `department` (ManyToOne) → DepartmentEntity - Подразделение
- `responsible` (ManyToOne) → UserEntity - Ответственный менеджер
- `status` (ManyToOne) → CompanyStatusEntity - Статус компании
- `info` (OneToOne) → ClientInfoEntity - Дополнительная информация
- `clientAccounts` (OneToMany) → ClientAccountEntity - Связь с аккаунтами
- `clientTypeServices` (OneToMany) → ClientTypeServiceEntity - Типы услуг
- `clientContractors` (OneToMany) → ClientContractorEntity - Контрагенты
- `clientContacts` (OneToMany) → ClientContactEntity - Контакты
- `calls` (OneToMany) → CallEntity - Звонки

**Примечание:** Client представляет собой подразделение компании (company_department), которое может иметь своего ответственного менеджера и статус.

#### Account (Аккаунт клиента)

**Таблица:** `cstmr.customer`

**Основные поля:**

- `id` - ID аккаунта
- `email` - Email
- `phone` - Телефон
- `password` - Пароль (хэшированный)
- `name`, `secondName`, `lastName` - ФИО
- `verificationCode` - Код верификации
- `verificationCodeExpiresAt` - Срок действия кода
- `dateCreate` - Дата создания
- `companyId` - ID компании (deprecated)
- `sourceId` - ID источника

**Связи:**

- `clientAccount` (OneToOne) → ClientAccountEntity - Связь с клиентом
- `orders` (OneToMany) → OrderEntity - Заказы
- `branch` (ManyToOne) → DepartmentEntity - Филиал
- `contractorDefault` (ManyToOne) → ContractorEntity - Контрагент по умолчанию
- `discount` (ManyToOne) → DiscountEntity - Скидка

**Геттер:**

- `company` - Получает компанию через ClientAccount → Client → Company

#### ClientAccount (Связь клиента и аккаунта)

**Таблица:** `cstmr.company_department_account`

**Связи:**

- `client` (ManyToOne) → ClientEntity - Клиент
- `account` (OneToOne) → AccountEntity - Аккаунт

**Назначение:** Связывает клиента (подразделение компании) с аккаунтом пользователя. Один клиент может иметь несколько аккаунтов.

#### Contractor (Контрагент)

**Таблица:** `cstmr.contractor`

**Основные поля:**

- `id` - ID контрагента
- `name` - Название
- `inn` - ИНН
- `kpp` - КПП
- `code1c` - Код в 1С

**Связи:**

- `clientContractors` (OneToMany) → ClientContractorEntity - Связь с клиентами

#### Contact (Контакт)

**Таблица:** `cstmr.contact`

**Основные поля:**

- `id` - ID контакта
- `name`, `secondName`, `lastName` - ФИО
- `position` - Должность

**Связи:**

- `phones` (OneToMany) → ContactPhoneEntity - Телефоны
- `clientContacts` (OneToMany) → ClientContactEntity - Связь с клиентами

#### Address (Адрес)

**Таблица:** `cstmr.address`

**Основные поля:**

- `id` - ID адреса
- `address` - Адрес
- `city` - Город
- `postalCode` - Почтовый индекс

**Связи:**

- `clientAddresses` (OneToMany) → ClientAddressEntity - Связь с клиентами

#### Call (Звонок)

**Таблица:** `cstmr.calls`

**Основные поля:**

- `id` - ID звонка
- `phoneNumber` - Номер телефона
- `phoneEts` - Номер ETS
- `dateCreate` - Дата создания
- `dc` - Дата создания (legacy)
- `incoming` - Входящий/исходящий
- `duration` - Длительность
- `status`, `statusCode` - Статус звонка
- `providerId` - ID провайдера
- `linkRecord` - Ссылка на запись
- `mango` (jsonb) - Данные от Mango
- `bitrixId` - ID в Bitrix
- `bitrixUserId` - ID пользователя Bitrix
- `dealId` - ID сделки в Bitrix
- `transcribe` - Транскрибация
- `winterraTaskId` - ID задачи WinterraAI

**Связи:**

- `user` (ManyToOne) → UserEntity - Пользователь
- `client` (ManyToOne) → ClientEntity - Клиент
- `status` (ManyToOne) → CallStatusEntity - Статус звонка

### 3. Заказы (ordr)

#### Order (Заказ)

**Таблица:** `ordr.order`

**Основные поля:**

- `id` - ID заказа
- `dateCreate` - Дата создания
- `comment` - Комментарий
- `uuid` - UUID для интеграции с 1С

**Связи:**

- `account` (ManyToOne) → AccountEntity - Аккаунт клиента
- `items` (OneToMany) → ItemEntity - Позиции заказа

#### Item (Позиция заказа)

**Таблица:** `ordr.item`

**Основные поля:**

- `id` - ID позиции
- `qty` - Количество
- `price` - Цена
- `comment` - Комментарий

**Связи:**

- `order` (ManyToOne) → OrderEntity - Заказ
- `offer` (ManyToOne) → OfferEntity - Предложение
- `status` (ManyToOne) → ItemStatusEntity - Статус позиции

#### Basket (Корзина)

**Таблица:** `ordr.basket`

**Связи:**

- `account` (ManyToOne) → AccountEntity - Аккаунт
- `offer` (ManyToOne) → OfferEntity - Предложение

### 4. Продукты (prdt)

#### Product (Товар)

**Таблица:** `prdt.product`

**Основные поля:**

- `id` - ID товара
- `oem` - OEM номер
- `name` - Название
- `weight` - Вес
- `dateCreate` - Дата создания
- `groupId` - ID группы товаров
- `crossGroupIdOld` - Старый ID кросс-группы

**Связи:**

- `brand` (ManyToOne) → BrandEntity - Бренд
- `productType` (ManyToOne) → ProductTypeEntity - Тип товара
- `product1c` (OneToOne) → Product1cEntity - Связь с 1С
- `offers` (OneToMany) → OfferEntity - Предложения
- `images` (OneToMany) → ProductImageEntity - Изображения
- `alternatives` (OneToMany) → AlternativeEntity - Альтернативы
- `kitMain` (OneToOne) → KitMainEntity - Комплект
- `crossGroup` (ManyToOne) → CrossGroupEntity - Кросс-группа
- `prices` (OneToMany) → ProductPriceEntity - Цены

#### Offer (Предложение)

**Таблица:** `prdt.offer`

**Основные поля:**

- `id` - ID предложения
- `price` - Цена
- `qty` - Количество на складе
- `reserved` - Зарезервировано

**Связи:**

- `product` (ManyToOne) → ProductEntity - Товар
- `priceList` (ManyToOne) → PriceListEntity - Прайс-лист
- `department` (ManyToOne) → DepartmentEntity - Подразделение
- `warehouse` (ManyToOne) → WarehouseEntity - Склад

#### Product1c (Товар 1С)

**Таблица:** `prdt.product_1c`

**Связи:**

- `product` (OneToOne) → ProductEntity - Товар

**Назначение:** Связь товара с данными из 1С.

#### PriceList (Прайс-лист)

**Таблица:** `prdt.price_list`

**Основные поля:**

- `id` - ID прайс-листа
- `name` - Название
- `active` - Активен ли

**Связи:**

- `offers` (OneToMany) → OfferEntity - Предложения

### 5. Программа лояльности (loyalty)

#### Loyalty (Программа лояльности)

**Таблица:** `loyalty.loyalty`

**Связи:**

- `company` (OneToOne) → CompanyEntity - Компания
- `brandRates` (OneToMany) → LoyaltyBrandRateEntity - Ставки по брендам
- `products` (OneToMany) → LoyaltyProductEntity - Товары программы
- `rewards` (OneToMany) → LoyaltyRewardEntity - Награды

#### LoyaltyProduct (Товар программы лояльности)

**Таблица:** `loyalty.loyalty_product`

**Связи:**

- `loyalty` (ManyToOne) → LoyaltyEntity - Программа
- `product` (ManyToOne) → ProductEntity - Товар
- `images` (OneToMany) → LoyaltyProductImagesEntity - Изображения
- `orders` (OneToMany) → LoyaltyProductOrderEntity - Заказы

### 6. Бонусная программа (bonus)

#### BonusPerson (Персона бонусной программы)

**Таблица:** `bonus.bonus_person`

**Основные поля:**

- `id` - ID персоны
- `name` - Имя
- `email` - Email
- `phone` - Телефон

**Связи:**

- `brandRates` (OneToMany) → BonusPersonBrandRateEntity - Ставки по брендам
- `departments` (OneToMany) → BonusPersonDepartmentEntity - Подразделения
- `rewards` (OneToMany) → BonusPersonRewardEntity - Награды
- `withdraws` (OneToMany) → BonusWithdrawEntity - Выводы средств

#### BonusPersonReward (Награда персоны)

**Таблица:** `bonus.bonus_person_reward`

**Связи:**

- `person` (ManyToOne) → BonusPersonEntity - Персона
- `rewardType` (ManyToOne) → BonusRewardTypeEntity - Тип награды

#### BonusWithdraw (Вывод средств)

**Таблица:** `bonus.bonus_withdraw`

**Основные поля:**

- `id` - ID вывода
- `amount` - Сумма
- `status` - Статус

**Связи:**

- `person` (ManyToOne) → BonusPersonEntity - Персона

## Ключевые связи между сущностями

### Иерархия клиентов

```
Company (Компания)
  └── Client (Клиент / Подразделение компании)
        ├── ClientAccount (Связь)
        │     └── Account (Аккаунт пользователя)
        │           └── Order (Заказ)
        │                 └── Item (Позиция заказа)
        │                       └── Offer (Предложение)
        │                             └── Product (Товар)
        ├── ClientContact (Связь)
        │     └── Contact (Контакт)
        ├── ClientContractor (Связь)
        │     └── Contractor (Контрагент)
        └── ClientAddress (Связь)
              └── Address (Адрес)
```

### Иерархия продуктов

```
Product (Товар)
  ├── Product1c (Связь с 1С)
  ├── Offer (Предложение)
  │     ├── PriceList (Прайс-лист)
  │     ├── Department (Подразделение)
  │     └── Warehouse (Склад)
  ├── ProductImage (Изображения)
  ├── ProductPrice (Цены)
  ├── Alternative (Альтернативы)
  └── KitMain (Комплект)
```

### Иерархия пользователей

```
User (Пользователь)
  ├── Section (Отдел)
  │     └── User (Руководитель)
  ├── Department (Подразделение)
  └── Account (Аккаунт клиента)
```

## Специальные поля и типы данных

### JSONB поля

**Client.bitrix** - Данные интеграции с Bitrix24:

```typescript
{
  dealId: string;
  categoryId?: number;
  departmentValue?: number;
  assignedById?: number;
  clientTypeValue?: number;
  potential?: number;
  monthsWithSales?: number;
  opportunity?: number;
  responsibleMonths?: number;
  lastSuccessfulCallDate?: string;
  monthsWithoutPurchaseSinceResponsible?: number;
  monthsWithoutPurchase?: number;
  stageId?: string;
  dealTypeId?: string;
}
```

**Call.mango** - Данные от Mango телефонии:

```typescript
Record<string, unknown>;
```

### UUID поля

- `Order.uuid` - UUID для интеграции с 1С

### Timestamp поля

- `createdAt` - Timestamp с timezone (timestamptz)
- `dateCreate` - Дата создания (date)
- `dc` - Дата создания (legacy)

## Индексы

### Основные индексы

**Product:**

- `product_idx_oem` - на поле `oem`
- `product_idx_weight` - на поле `weight`

**Order:**

- `order_idx` - на поле `customer_id` (через связь)

## Связи Many-to-Many

Связи Many-to-Many реализованы через промежуточные таблицы:

- **ClientAccount** - связь Client ↔ Account
- **ClientContact** - связь Client ↔ Contact
- **ClientContractor** - связь Client ↔ Contractor
- **ClientAddress** - связь Client ↔ Address
- **ClientTypeService** - связь Client ↔ TypeService
- **BonusPersonDepartment** - связь BonusPerson ↔ Department
- **BonusPersonBrandRate** - связь BonusPerson ↔ BrandRate

## Миграции

Миграции базы данных управляются через MikroORM. Для создания миграции:

```bash
yarn mikro-orm migration:create
```

Для применения миграций:

```bash
yarn mikro-orm migration:up
```

## Репозитории

Каждая сущность имеет свой репозиторий для работы с данными:

- `UserRepository` - работа с пользователями
- `ClientRepository` - работа с клиентами
- `AccountRepository` - работа с аккаунтами
- `OrderRepository` - работа с заказами
- `ProductRepository` - работа с товарами
- И т.д.

Репозитории находятся в той же директории, что и entity файлы.

## Best Practices

### Работа с связями

1. **Использовать populate()** для загрузки связанных данных:

```typescript
const client = await em.findOne(
	ClientEntity,
	{ id },
	{
		populate: ['company', 'department', 'responsible'],
	},
);
```

2. **Избегать N+1 проблем** - использовать DataLoader или батчинг

3. **Использовать Reference** для FK без загрузки:

```typescript
const client = em.getReference(ClientEntity, clientId);
```

### Работа с JSONB

1. **Типизировать JSONB поля** через TypeScript интерфейсы
2. **Использовать индексы** для JSONB полей при необходимости
3. **Валидировать данные** перед сохранением в JSONB

### Производительность

1. **Использовать индексы** для часто запрашиваемых полей
2. **Избегать SELECT \*** - выбирать только нужные поля
3. **Использовать пагинацию** для больших списков
4. **Кэшировать** часто запрашиваемые данные

## Дополнительные сущности

### Права доступа (rights)

- **Role** - Роли
- **Rule** - Правила доступа
- **Module** - Модули системы
- **Component** - Компоненты
- **UserRule**, **RoleRule** - Связи пользователей и ролей с правилами

### Задачи (task)

- **Task** - Задачи
- **TaskType** - Типы задач

### Интеграции

- **OutboxTask** - Исходящие задачи (outbox pattern)
- **DocumentOnec** - Документы 1С
- **EmployeOnec** - Сотрудники 1С
- **OffersOutgoing** - Исходящие предложения

### Аналитика

- **Hit** - Пробои на сайте
- **HitOffer** - Пробои предложений
- **HitCatalog** - Пробои каталога
- **ClientStatDay** - Статистика клиентов по дням
- **ClientAnalys** - Анализ взаимодействия с клиентом

### Файлы

- **File** - Файлы
- **PriceListUpload** - Загрузки прайс-листов
- **PriceListUploadProduct** - Товары из загруженных прайс-листов

## Заключение

База данных организована по схемам для логического разделения доменов. Основные домены:

1. **Управление** - пользователи, отделы, права
2. **Клиенты** - компании, клиенты, аккаунты, контакты
3. **Заказы** - заказы и позиции
4. **Продукты** - товары, предложения, цены
5. **Лояльность** - программы лояльности
6. **Бонусы** - бонусная программа

Каждая сущность имеет свой репозиторий для работы с данными, что обеспечивает разделение ответственности и упрощает тестирование.


