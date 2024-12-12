import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';


const entityMetadata: EntityMetadataMap = {
  Hero: {},
  User: {},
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
    }
  }
};
