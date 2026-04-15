import { gql } from 'apollo-angular';

export const CREATE_ROLE_FOR_MODULE5 = gql`
	mutation CreateRoleForModule5($input: RoleCreateInput!) {
		createRoleForModule5(input: $input) {
			id
			name
			title
			description
			priority
			moduleId
		}
	}
`;
