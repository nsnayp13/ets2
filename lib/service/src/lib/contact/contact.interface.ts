/** Телефон для создания контакта */
export type ContactCreatePhoneType = {
	phoneNumber?: string | null;
	ext?: string | null;
};

/** Вход для создания контакта с привязкой к клиенту (clientId обязателен) */
export type ContactCreateWithClientType = {
	clientId: number;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	position?: string | null;
	enabled?: boolean;
	phones?: ContactCreatePhoneType[];
};

/** Вход для обновления существующего контакта */
export type ContactUpdateType = {
	id: number;
	clientId?: number;
	name?: string | null;
	secondName?: string | null;
	lastName?: string | null;
	position?: string | null;
	enabled?: boolean;
	phones?: ContactCreatePhoneType[];
};
