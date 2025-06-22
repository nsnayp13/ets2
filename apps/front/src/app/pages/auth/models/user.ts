import { Role } from './role';

export interface IUser {
	id?: number;
	name?: string;
	lastName?: string;
	email: string;
	active?: true;
	headId?: 1;
	role?: Role;
	accessToken?: string;
	refreshToken?: string | null;
}

export interface IUserToken {
	id?: number;
	email: string;
	exp?: string;
	token?: string;
}
