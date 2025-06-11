export class Client {
	accountId: number | undefined;
	email: string | undefined;
	role: string | undefined;
	logged_in?: any;
	logged_in_as?: {
		id: string;
		email: string;
	};
}

export interface LoggedIn {
	id: string | undefined;
	email: string | undefined;
}
