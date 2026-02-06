import { gql } from 'apollo-angular';
import { TaskOutput } from '@common/back-gql/graphql';

export const GET_TASKS = gql`
	query GetTasks($filter: TaskFilterInput) {
		tasks(filter: $filter) {
			id
			title
			content
			shortDescription
			dateCreate
			dateCreateTz
			dateStart
			dateDeadline
			dateDeadlineTz
			dateClose
			dateWaitEnd
			userId
			ownerId
			typeId
			type
			entityId
			entityTypeId
			priorityId
			groupId
			forEveryClient
			user {
				id
				name
				secondName
				lastName
				shortName
			}
			owner {
				id
				name
				secondName
				lastName
				shortName
			}
		}
	}
`;

export interface GetTasksResponse {
	tasks: TaskOutput[];
}
