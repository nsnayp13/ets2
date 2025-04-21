contacts-comp2

### не актуальный из-за перехода на graphql

## Компонент с ngrx data и фасадами

## После генерации

### в app.config

подключить в
{ provide: DefaultDataServiceConfig, useValue: nameDefaultDataServiceConfig }
И
provideEntityData(nameEntityConfig, withEffects())
или настроить provide в нужном месте

## Параметры

--nameEndpoint : имя endpoints в name-entity-metadata.ts

Добавить типизацию
! Реализовать добавление типов которые генерирует swagger
npm run generate:openapi-gen-app
