/**
 * Re-export ProfileModel из общего пакета.
 * AuthStore хранит именно ProfileModel — единый источник данных профиля.
 */
export type { ProfileModel } from '@common/back-gql/graphql';
