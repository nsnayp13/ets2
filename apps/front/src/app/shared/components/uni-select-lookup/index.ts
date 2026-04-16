/**
 * Uni Select Lookup Component
 *
 * Универсальный компонент для выбора сущностей с поиском и кэшированием
 */

export { UniSelectLookupComponent } from './uni-select-lookup.component';
export { UniSelectLookupFacade } from './uni-select-lookup.facade';
export { UniSelectLookupStore } from './uni-select-lookup.store';
export type {
	LookupOption,
	LookupConfig,
	GetItemQuery,
	GetItemsQuery,
} from './uni-select-lookup.types';

// Примеры для users
export {
	createUserLookupConfig,
	createGetUserQuery,
	createGetUsersQuery,
	formatUserDisplayName,
} from './user-select-lookup.example';
export {
	GET_USER_LOOKUP,
	GET_USERS_LOOKUP,
	type GetUserLookupResponse,
	type GetUsersLookupResponse,
	type GetUserLookupVariables,
	type GetUsersLookupVariables,
} from './users-select-lookup.graphql';

// Примеры для contractors
export {
	createContractorLookupConfig,
	createGetContractorQuery,
	createGetContractorsQuery,
} from './contractor-select-lookup.example';
export { GET_CONTRACTOR_LOOKUP, GET_CONTRACTORS_LOOKUP } from './contractors-select-lookup.graphql';
