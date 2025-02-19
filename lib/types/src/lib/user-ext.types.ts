export type UserExtResponse = {
	id?: number;
	userId: number;
	providerId: number;
	ext: string;
};

export type UserExtsState = {
	id?: number;
	userExts: UserExtResponse[];
};

export type ChangeData = {
	data: UserExtResponse;
	key: {
		id: number;
	};
	type?: string;
};

export interface ICustomDisplayExpr {
	id?: number;
	active: boolean;
	lastName: string;
	name: string;
}
