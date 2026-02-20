import { gql } from '@apollo/client';

// GraphQL запрос для получения списка пользователей
export const GET_USERS = gql`
	query GetUsers($active: Boolean, $isFake: Boolean, $ids: [Int!]) {
		users(active: $active, isFake: $isFake, ids: $ids) {
			id
			name
			name1c
			secondName
			lastName
			active
			sectionId
			accountId
			departmentId
			department {
				id
				title
			}
			section {
				id
				title
			}
			email
			phoneWork
			phonesLinked
			showInListManager
			showInMonitor
			photoFileId
		}
	}
`;

// GraphQL запрос для получения одного пользователя
export const GET_USER = gql`
	query GetUser($id: Int!) {
		user(id: $id) {
			id
			name
			name1c
			secondName
			lastName
			active
			sectionId
			accountId
			departmentId
			section {
				id
				title
			}
			email
			phoneWork
			phonesLinked
			position
			showInListManager
			showInMonitor
			showInContacts
			isFake
			userExts {
				id
				ext
				providerId
			}
			roles {
				id
				name
				title
				description
			}
			accessDepartments {
				id
				title
			}
			photoFileId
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
			sectionId
			accountId
			departmentId
			email
			phoneWork
			phonesLinked
			showInListManager
			showInMonitor
			userExts {
				id
				ext
				providerId
			}
			roles {
				id
				name
				title
				description
			}
			accessDepartments {
				id
				title
			}
			photoFileId
		}
	}
`;

// GraphQL мутация для обновления пользователя
export const UPDATE_USER = gql`
	mutation UpdateUser($input: UserUpdateInput!) {
		updateUser(input: $input) {
			id
			name
			name1c
			secondName
			lastName
			active
			sectionId
			accountId
			departmentId
			section {
				id
				title
			}
			email
			phoneWork
			phonesLinked
			position
			showInListManager
			showInMonitor
			showInContacts
			isFake
			userExts {
				id
				ext
				providerId
			}
			roles {
				id
				name
				title
				description
			}
			accessDepartments {
				id
				title
			}
			photoFileId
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
	name1c?: string;
	secondName?: string;
	lastName?: string;
	active?: boolean;
	departmentId?: number;
	sectionId?: number;
	accountId?: number;
	partnerId?: number;
	partner?: {
		id: number;
		name: string;
	};
	section?: {
		id: number;
		title: string | null;
	};
	email?: string;
	phoneWork?: string;
	position?: string;
	showInListManager?: boolean;
	showInMonitor?: boolean;
	showInContacts?: boolean;
	isFake?: boolean;
	userExts?: {
		id: number;
		ext: string | null;
		providerId: number;
	}[];
	roles?: {
		id: number;
		name: string;
		title?: string;
		description?: string;
	}[];
	accessDepartments?: {
		id: number;
		title?: string;
	}[];
	photoFileId?: number | null;
	phonesLinked?: number[] | null;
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
