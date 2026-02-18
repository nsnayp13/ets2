import { gql } from 'apollo-angular';

export const GET_COMPONENTS = gql`
	query GetComponents($filter: ComponentFilterInput) {
		components(filter: $filter) {
			id
			name
			title
			desc
			moduleId
		}
	}
`;

export const GET_USER_COMPONENT_RIGHTS = gql`
	query GetUserComponentRights($userId: Int!) {
		userComponentRights(userId: $userId) {
			componentId
			read
			write
		}
	}
`;

export const SAVE_USER_COMPONENT_RIGHTS = gql`
	mutation SaveUserComponentRights($input: ComponentUserRightsSaveInput!) {
		saveUserComponentRights(input: $input) {
			componentId
			read
			write
		}
	}
`;
