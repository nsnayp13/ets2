export type JwtPayloadType = {
	id: number;
	email: string;
	sessionId: number;
	issuedAt: string; // ISO string
};
