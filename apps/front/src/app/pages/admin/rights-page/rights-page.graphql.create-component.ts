import { gql } from 'apollo-angular';

export const CREATE_COMPONENT_FOR_MODULE5 = gql`
	mutation CreateComponentForModule5($input: ComponentCreateInput!) {
		createComponentForModule5(input: $input) {
			id
			name
			title
			desc
			moduleId
		}
	}
`;

export const UPDATE_COMPONENT = gql`
	mutation UpdateComponent($input: ComponentUpdateInput!) {
		updateComponent(input: $input) {
			id
			name
			title
			desc
			moduleId
		}
	}
`;

