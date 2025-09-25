export interface CreateUserExtInterface {
	userId: number;
	providerId: number;
	ext: string;
}

export type UpdateUserExtInterface = CreateUserExtInterface;

export interface UserExtInterface extends CreateUserExtInterface {
	id: number;
}
