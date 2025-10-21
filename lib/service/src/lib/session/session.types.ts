export type SessionFields = {
	id: number;
	accountId: number;
	deviceName: string | null;
	ip: string | null;
	expiresAt: Date;
	tokenIssuedAt: Date | null;
};
