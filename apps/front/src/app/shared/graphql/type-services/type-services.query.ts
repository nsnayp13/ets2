import { gql } from 'apollo-angular';
import { TypeServiceOutput } from '@common/back-gql/graphql';

// GraphQL запрос для получения всех типов сервисов
export const GET_TYPE_SERVICES_QUERY = gql`
	query TypeServices {
		typeServices {
			id
			name
			description
		}
	}
`;

// Типы для GraphQL ответа из @common
export type TypeServicesResponse = {
	typeServices: TypeServiceOutput[];
};
