import {DefaultDataServiceConfig, EntityMetadataMap} from '@ngrx/data';
import {environment} from '@environments/environment';

const entityMetadata: EntityMetadataMap = {
  User: {},
  Profile: {},
  CallProvider: {},
  UserExt: {},
  Client: {},
  BusinessActivity: {},
  Contactrx: {},
};

const pluralNames = {UserExt: 'UserExt', Client: 'Client'};

export const entityConfig = {
  entityMetadata,
  pluralNames,
};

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
    Profile: {
      entityResourceUrl: `${environment.apiUrl}/users/`,
      collectionResourceUrl: `${environment.apiUrl}/users/`,
    },
    CallProvider: {
      entityResourceUrl: `${environment.apiUrl}/call-provider/`,
      collectionResourceUrl: `${environment.apiUrl}/call-provider/`,
    },
    Client: {
      entityResourceUrl: `${environment.apiUrl}/client/reportResponsible/`,
      collectionResourceUrl: `${environment.apiUrl}/client/reportResponsible/`,
    },
    BusinessActivity: {
      entityResourceUrl: `${environment.apiUrl}/client/reportResponsible/`,
      collectionResourceUrl: `${environment.apiUrl}/client/reportResponsible/`,
    },
    Contactrx: {
      entityResourceUrl: `${environment.apiUrl}/department/`,
      collectionResourceUrl: `${environment.apiUrl}/department/`,
    },
  },
};
