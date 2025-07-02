export interface Client {
	accountId: number | undefined;
	email: string;
	role: string | undefined;
	logged_in?: LoggedIn[] | undefined;
	logged_in_as?: {
		id: string | undefined;
		email: string | undefined;
	};
}

export interface ClientWithId extends Client {
	id: string;
	name?: string;
	clientName?: string;
}

export interface AccountSearchResult {
	id: number;
	email: string;
	name?: string;
	clientName?: string;
}

export interface LoggedIn {
	id: string;
	email: string;
	name?: string;
	clientName?: string;
}
