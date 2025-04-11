import {DefaultDataServiceConfig, EntityMetadataMap} from '@ngrx/data';
import {environment} from '@environments/environment';

const <%= name %>EntityMetadata: EntityMetadataMap = {
  <%= className %>: {},
};

const pluralNames = {};

export const <%= name %>EntityConfig = {
  entityMetadata: <%= name %>EntityMetadata,
  pluralNames,
};

export const <%= name %>DefaultDataServiceConfig: DefaultDataServiceConfig = {
  root: environment.apiUrl,
  entityHttpResourceUrls: {
    <%= className %>: {
      entityResourceUrl: `${environment.apiUrl}/<%= nameEndpoint %>/`,
      collectionResourceUrl: `${environment.apiUrl}/<%= nameEndpoint %>/`,
    }
  },
};
