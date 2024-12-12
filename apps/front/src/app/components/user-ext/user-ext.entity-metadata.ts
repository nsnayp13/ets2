import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';

const entityMetadata: EntityMetadataMap = {
  User: {},
  UserExt: {
    entityDispatcherOptions: {
      // Опции для настройки поведения диспетчера
    }
  }
};

const pluralNames = { UserExt: 'UserExt' };

export const entityConfig = {
  entityMetadata,
  pluralNames,
};

export const defaultDataServiceConfig: DefaultDataServiceConfig = {
  root: 'http://localhost:3000/api/',
  entityHttpResourceUrls: {
    FooBar: {
      entityResourceUrl: 'http://localhost:3000/api/user-ext',
      collectionResourceUrl: 'http://localhost:3000/api/user-ext'
    }
  }
};
