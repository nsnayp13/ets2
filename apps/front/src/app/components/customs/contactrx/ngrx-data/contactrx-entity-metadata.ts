import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';
import { environment } from '@environments/environment';

const contactrxEntityMetadata: EntityMetadataMap = {
	Contactrx: {},
};

export const contactrxEntityConfig = {
  EntityMetadata: contactrxEntityMetadata,
};

export const contactrxDefaultDataServiceConfig: DefaultDataServiceConfig = {
	root: environment.apiUrl,
	entityHttpResourceUrls: {
		Contactrx: {
			entityResourceUrl: `${environment.apiUrl}/department/`,
			collectionResourceUrl: `${environment.apiUrl}/department/`,
		},
	},
};
