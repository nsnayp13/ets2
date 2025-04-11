<%= name %>

## Компонент с ngrx data и фасадами 
## После генерации 

### в name-entity-metadata.ts

поменять имя endpoint

entityHttpResourceUrls: {
  Name: {
    entityResourceUrl: `${environment.apiUrl}/name/`,
    collectionResourceUrl: `${environment.apiUrl}/name/`,
  },
},

### в app.config

подключить в
{ provide: DefaultDataServiceConfig, useValue: nameDefaultDataServiceConfig }
И
provideEntityData(nameEntityConfig, withEffects())
или настроить provide в нужном месте


Добавить типизацию


! Реализовать добавление типов который генерирует swagger
npm run generate:openapi-gen-app

