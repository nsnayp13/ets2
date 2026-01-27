import { gql } from 'apollo-angular';

export const GET_DEPARTMENTS = gql`
	query GetDepartments {
		departments {
			id
			title
			shortName
		}
	}
`;

export const GET_DEPARTMENT_MAPS = gql`
	query GetDepartmentMaps($filter: DepartmentMapFilterInput) {
		departmentMaps(filter: $filter) {
			id
			fromId
			toId
			srok
			coef
			airTimeframe
			airPrice
			active
			airActive
		}
	}
`;

export const SAVE_DEPARTMENT_MAP_DIRECTIONS = gql`
	mutation SaveDepartmentMapDirections($input: DepartmentMapSaveDirectionsInput!) {
		saveDepartmentMapDirections(input: $input) {
			id
			fromId
			toId
			srok
			coef
			airTimeframe
			airPrice
			active
			airActive
		}
	}
`;
