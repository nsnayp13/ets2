import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';
import { environment } from '@environments/environment';

const entityMetadata: EntityMetadataMap = {
	Clients: {},
};

const pluralNames = { Clients: 'Clients' };

export const entityConfig = {
	entityMetadata,
	pluralNames,
};

export const defaultDataServiceConfig: DefaultDataServiceConfig = {
	root: environment.apiUrl,
	entityHttpResourceUrls: {
		Clients: {
			entityResourceUrl: `${environment.apiUrl}/user-ext/`,
			collectionResourceUrl: `${environment.apiUrl}/user-ext/`,
		},
	},
};
