// Интерфейс для данных формы пользователя
// export interface UserFormData {
// 	id?: number | null;
// 	name?: string;
// 	name1c?: string | null;
// 	secondName?: string | null;
// 	lastName?: string | null;
// 	active?: boolean;
// 	departmentId?: number | null;
// 	sectionId?: number | null;
// 	accountId?: number | null;
// 	email?: string | null;
// 	phoneWork?: string | null;
// 	position?: string | null;
// 	showInListManager?: boolean;
// 	showInMonitor?: boolean;
// 	showInContacts?: boolean;
// 	isFake?: boolean;
// 	userExts?: UserExtData[];
// 	roles?: number[]; // Массив ID ролей
// }

export interface AccountFormData {
	id?: number | null;
	email?: string | null;
	phone?: string | null;
	name?: string | null;
	lastName?: string | null;
	active?: boolean | null;
	apiEnabled?: boolean | null;
	complexEnabled?: boolean | null;
	minOrderSum?: number | null;
}

// // Интерфейс для опций партнера
// export interface PartnerOption {
// 	value: string;
// 	label: string;
// }

// // Интерфейс для опций департамента
// export interface DepartmentOption {
// 	value: string;
// 	label: string;
// }

// // Интерфейс для user_exts
// export interface UserExtData {
// 	id?: number; // Опционально, т.к. при создании нового элемента id нет
// 	ext: string | null;
// 	providerId?: number;
// }

// // Интерфейс для ролей пользователя
// export interface RoleData {
// 	id: number;
// 	name: string;
// 	title?: string;
// 	description?: string;
// }
