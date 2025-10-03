import { gql } from '@apollo/client';

// GraphQL запрос для получения списка пользователей
export const GET_USERS = gql`
	query GetUsers($active: Boolean, $isFake: Boolean, $ids: [Int!]) {
		users(active: $active, isFake: $isFake, ids: $ids) {
			id
			name
			secondName
			lastName
			active
			departmentId
			partnerId
			partner {
				id
				name
			}
			email
			phoneWork
			showInListManager
			showInMonitor
		}
	}
`;

// GraphQL запрос для получения одного пользователя
export const GET_USER = gql`
	query GetUser($id: Int!) {
		user(id: $id) {
			id
			name
			secondName
			lastName
			active
			departmentId
			partnerId
			email
			phoneWork
			showInListManager
			showInMonitor
		}
	}
`;

// GraphQL мутация для создания пользователя
export const CREATE_USER = gql`
	mutation CreateUser($input: UserCreateInput!) {
		createUser(input: $input) {
			id
			name
			secondName
			lastName
			active
			departmentId
			partnerId
			email
			phoneWork
			showInListManager
			showInMonitor
		}
	}
`;

// GraphQL мутация для обновления пользователя
export const UPDATE_USER = gql`
	mutation UpdateUser($input: UserUpdateInput!) {
		updateUser(input: $input) {
			id
			name
			secondName
			lastName
			active
			departmentId
			partnerId
			email
			phoneWork
			showInListManager
			showInMonitor
		}
	}
`;

// GraphQL мутация для удаления пользователя
export const DELETE_USER = gql`
	mutation DeleteUser($id: Int!) {
		deleteUser(id: $id)
	}
`;

// Интерфейсы для ответов GraphQL
export interface UserResponse {
	id: number;
	name?: string;
	secondName?: string;
	lastName?: string;
	active?: boolean;
	departmentId?: number;
	partnerId?: number;
	partner?: {
		id: number;
		name: string;
	};
	email?: string;
	phoneWork?: string;
	showInListManager?: boolean;
	showInMonitor?: boolean;
}

export interface GetUsersResponse {
	users: UserResponse[];
}

export interface GetUserResponse {
	user: UserResponse;
}

export interface CreateUserResponse {
	createUser: UserResponse;
}

export interface UpdateUserResponse {
	updateUser: UserResponse;
}

export interface DeleteUserResponse {
	deleteUser: boolean;
}
