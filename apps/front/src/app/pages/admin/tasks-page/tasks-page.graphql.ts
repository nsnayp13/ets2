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
			outOfDate
			dateWaitEnd
			userId
			ownerId
			typeId
			type
			entityId
			entityTypeId
			clientName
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

/** Формат строки для таблицы «Мои задачи» (совместим с report/deals-my: snake_case + client, out_of_date). */
export interface MyTasksRow {
	id: number | string;
	title: string;
	user_id: number;
	owner_id: number | null;
	client: string;
	company_name: string;
	date_create: string;
	date_deadline: string | null;
	date_close: string | null;
	out_of_date: boolean;
}

export function mapTaskToMyTasksRow(task: TaskOutput & { outOfDate?: boolean }): MyTasksRow {
	const out_of_date =
		typeof task.outOfDate === 'boolean'
			? task.outOfDate
			: (() => {
					const now = Date.now() / 1000;
					const deadline = task.dateDeadline
						? (typeof task.dateDeadline === 'string'
								? new Date(task.dateDeadline).getTime() / 1000
								: (task.dateDeadline as Date).getTime() / 1000)
						: null;
					const close = task.dateClose
						? typeof task.dateClose === 'string'
							? new Date(task.dateClose).getTime() / 1000
							: (task.dateClose as Date).getTime() / 1000
						: null;
					return deadline ? (close ? close > deadline : now > deadline) : false;
				})();
	return {
		id: task.id,
		title: task.title,
		user_id: task.userId,
		owner_id: task.ownerId ?? null,
		client: task.clientName ?? '',
		company_name: task.clientName ?? '',
		date_create: task.dateCreate as unknown as string,
		date_deadline: task.dateDeadline as string | null,
		date_close: task.dateClose as string | null,
		out_of_date,
	};
}

export const GET_TASK = gql`
	query GetTask($id: String!) {
		task(id: $id) {
			id
			title
			shortDescription
			content
			dateCreate
			dateDeadline
			dateClose
			outOfDate
			clientName
			entityId
			entityTypeId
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
			comments {
				id
				text
				dateCreate
				user {
					shortName
				}
			}
		}
	}
`;

/** Элемент комментария в ответе GetTask (с полем user для отображения). */
export interface TaskCommentItem {
	id: string;
	text: string | null;
	dateCreate: string;
	user?: { shortName?: string } | null;
}

export type TaskWithComments = TaskOutput & { comments?: TaskCommentItem[] };

export interface GetTaskResponse {
	task: TaskWithComments | null;
}

export const CREATE_TASK_COMMENT = gql`
	mutation CreateTaskComment($taskId: String!, $text: String!) {
		createTaskComment(taskId: $taskId, text: $text) {
			id
			taskId
			userId
			text
			dateCreate
		}
	}
`;

export interface CreateTaskCommentResponse {
	createTaskComment: {
		id: string;
		taskId: string;
		userId: number;
		text: string | null;
		dateCreate: string;
	};
}

export const CLOSE_TASK = gql`
	mutation CloseTask($id: String!, $dateClose: DateTime!) {
		updateTask(input: { id: $id, dateClose: $dateClose }) {
			id
			dateClose
		}
	}
`;

export interface CloseTaskResponse {
	updateTask: { id: string; dateClose: string | null };
}
