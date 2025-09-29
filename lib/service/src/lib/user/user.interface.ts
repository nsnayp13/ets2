export interface UserCreateInterface {
	headId?: number;
	name: string;
	secondName?: string;
	lastName: string;
	active: boolean;
	departmentId?: number;
	customerId?: number;
	partnerId?: number;
	email?: string;
	phoneWork?: string;
	showInListManager?: boolean;
	showInMonitor?: boolean;
}

export type UserUpdateInterface = Partial<UserCreateInterface>;

export interface UserResponseInterface extends UserCreateInterface {
	id: number;
}
