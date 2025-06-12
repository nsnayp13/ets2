import {DefaultDataServiceConfig, EntityMetadataMap, provideEntityData, withEffects} from '@ngrx/data';
import {environment} from '@environments/environment';

export const <%= name %>EntityMetadata: EntityMetadataMap = {
  <%= className %>: {},
};

export const pluralNames = {};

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

// --- Главный экспорт в app.config
export const provide<%= className %> = [
    provideEntityData(
        <%= name %>EntityConfig<% if (effectsEnabled) { %>, withEffects()<% } %>
  ),
  {
    provide: DefaultDataServiceConfig,
        useValue: <%= name %>DefaultDataServiceConfig
  }
];
