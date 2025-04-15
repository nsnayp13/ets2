import {
	DefaultDataServiceConfig,
	EntityMetadataMap,
	provideEntityData,
	withEffects,
} from '@ngrx/data';
import { environment } from '@environments/environment';

export const contactrxEntityMetadata: EntityMetadataMap = {
	Contactrx: {},
};

export const pluralNames = {};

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

// --- Главный экспорт в app.config
export const provideContactrx = [
	provideEntityData(contactrxEntityConfig, withEffects()),
	{
		provide: DefaultDataServiceConfig,
		useValue: contactrxDefaultDataServiceConfig,
	},
];
