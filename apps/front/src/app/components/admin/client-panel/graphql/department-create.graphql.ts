import { gql } from 'apollo-angular';

export const CREATE_DEPARTMENT_WITH_RESPONSIBLE = gql`
	mutation CreateDepartmentWithResponsible(
		$companyId: Int!
		$departmentId: Int!
		$responsibleId: Int!
	) {
		createDepartmentWithResponsible(
			input: {
				companyId: $companyId
				departmentId: $departmentId
				responsibleId: $responsibleId
			}
		)
	}
`;

export interface CreateDepartmentWithResponsibleResponse {
	createDepartmentWithResponsible: boolean;
}
