import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';


const entityMetadata: EntityMetadataMap = {
  User: {},
  CallProvider: {},
  UserExt: {
    entityDispatcherOptions: {}
  }
};

const pluralNames = { UserExt: 'UserExt' };

export const entityConfig = {
  entityMetadata,
  pluralNames,
};


// ToDo: Настроить env
// ToDo: Настроить базовый путь по умолчанию для Store
export const defaultDataServiceConfig: DefaultDataServiceConfig = {
  root: 'http://localhost:3000/api/',
  entityHttpResourceUrls: {
    UserExt: {
      entityResourceUrl: 'http://localhost:3000/api/user-ext/',
      collectionResourceUrl: 'http://localhost:3000/api/user-ext/'
    },
    User: {
      entityResourceUrl: 'http://localhost:3000/api/users/',
      collectionResourceUrl: 'http://localhost:3000/api/users/'
    },
    CallProvider: {
      entityResourceUrl: 'http://localhost:3000/api/call-provider/',
      collectionResourceUrl: 'http://localhost:3000/api/call-provider/'
    }
  }
};
