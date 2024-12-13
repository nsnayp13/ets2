import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';
import { environment } from '../../../environments/environment';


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

console.log('environment.apiUrl', environment.apiUrl);

export const defaultDataServiceConfig: DefaultDataServiceConfig = {
  root: environment.apiUrl,
  entityHttpResourceUrls: {
    UserExt: {
      entityResourceUrl: `${environment.apiUrl}/user-ext/`,
      collectionResourceUrl: `${environment.apiUrl}/user-ext/`,
    },
    User: {
      entityResourceUrl: `${environment.apiUrl}/users/`,
      collectionResourceUrl: `${environment.apiUrl}/users/`,
    },
    CallProvider: {
      entityResourceUrl: `${environment.apiUrl}/call-provider/`,
      collectionResourceUrl: `${environment.apiUrl}/call-provider/`,
    },
  },
};
