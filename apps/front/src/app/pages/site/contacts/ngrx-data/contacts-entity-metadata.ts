import {
	DefaultDataServiceConfig,
	EntityMetadataMap,
	provideEntityData,
	withEffects,
} from '@ngrx/data';
import { environment } from '@environments/environment';

export const contactsEntityMetadata: EntityMetadataMap = {
	Contacts: {},
};

export const pluralNames = {};

export const contactsEntityConfig = {
	entityMetadata: contactsEntityMetadata,
	pluralNames,
};

export const contactsDefaultDataServiceConfig: DefaultDataServiceConfig = {
	root: environment.apiUrlETS,
	entityHttpResourceUrls: {
		Contacts: {
			entityResourceUrl: `${environment.apiUrlETS}/department/`,
			collectionResourceUrl: `${environment.apiUrlETS}/department/`,
		},
	},
};

// --- Главный экспорт в app.config
export const provideContacts = [
	provideEntityData(contactsEntityConfig, withEffects()),
	{
		provide: DefaultDataServiceConfig,
		useValue: contactsDefaultDataServiceConfig,
	},
];
