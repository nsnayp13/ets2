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
		}
	}
`;

export const SAVE_USER_COMPONENT_RIGHTS = gql`
	mutation SaveUserComponentRights($input: ComponentUserRightsSaveInput!) {
		saveUserComponentRights(input: $input) {
			componentId
		}
	}
`;

export const GET_ROLE_COMPONENT_RIGHTS = gql`
	query GetRoleComponentRights($roleId: Int!) {
		roleComponentRights(roleId: $roleId) {
			componentId
		}
	}
`;

export const SAVE_ROLE_COMPONENT_RIGHTS = gql`
	mutation SaveRoleComponentRights($input: ComponentRoleRightsSaveInput!) {
		saveRoleComponentRights(input: $input) {
			componentId
		}
	}
`;
