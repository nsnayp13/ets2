import { DefaultDataServiceConfig, EntityMetadataMap } from '@ngrx/data';
import { environment } from '@environments/environment';

const contactrxEntityMetadata: EntityMetadataMap = {
	Contactrx: {},
};

const pluralNames = {};

export const contactrxEntityConfig = {
	entityMetadata: contactrxEntityMetadata,
	pluralNames,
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
