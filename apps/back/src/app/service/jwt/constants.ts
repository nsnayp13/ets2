import { JWT_SECRET } from '../../const/jwt.secret';

export const jwtConstants = {
	secret: JWT_SECRET,
	refreshTtlMin: '1000m',
	accessTtlMin: '540m',
};
