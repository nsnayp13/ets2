import { JWT_SECRET } from '../../const/jwt.secret';

export const jwtConstants = {
	secret: JWT_SECRET,
	refreshTtlMin: '60m',
	accessTtlMin: '30m',
};
