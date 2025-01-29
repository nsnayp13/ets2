import { Role } from './role';

export interface IUser {
	id?: number;
	name?: string;
	lastName?: string;
	email: string;
	active?: true;
	headId?: 1;
	role?: Role;
	token?: string;
	jwtToken?: string;
}
