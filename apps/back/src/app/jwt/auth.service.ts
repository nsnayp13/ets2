import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import * as bcrypt from 'bcrypt';

import { JwtService } from './jwt.service';
import { AccountEntity, JwtRefreshTokenEntity, PartnerEntity } from '@ets/service';

@Injectable()
export class AuthService {
	constructor(
		private readonly em: EntityManager,
		private jwtService: JwtService,
	) {}

	async signin(email: string, password: string) {
		const account = await this.em.getRepository(AccountEntity).findOne({ email });
		if (!account) {
			throw new UnauthorizedException();
		}
		const hashedPassword = account.password;
		const isPasswordMatch = await bcrypt.compare(password, hashedPassword);
		if (isPasswordMatch) {
			const tokens = await this.jwtService.pairCreate(account);
			return { ...tokens };
		} else {
			throw new UnauthorizedException();
		}
	}

	async signup(email: string, password: string, phone: number, departmentId: number) {
		const department = await this.em.getRepository(PartnerEntity).findOne(departmentId);
		if (!department) {
			throw new HttpException(`Подразделение ${departmentId} не найдено`, 400);
		}
		let account = await this.em.getRepository(AccountEntity).findOne({ email });
		if (account) {
			throw new HttpException(`Аккаунт с таким адресом почты ${email} уже существует`, 400);
		}
		account = await this.em.getRepository(AccountEntity).findOne({ phone });
		if (account) {
			throw new HttpException(
				`Аккаунт с таким номером телефона ${phone} уже существует`,
				400,
			);
		}
		account = await this.create(email, phone, password, department);
		await this.em.persistAndFlush(account);
		const tokens = await this.jwtService.pairCreate(account);
		return { ...tokens };
	}

	private async create(
		email: string,
		phone: number,
		password: string,
		partner: PartnerEntity,
	): Promise<AccountEntity> {
		const saltRounds = 10;
		const hashedPassword = await bcrypt.hash(password, saltRounds);
		const user = new AccountEntity();
		user.email = email;
		user.password = hashedPassword;
		user.phone = phone;
		user.branch.id = partner.id;

		return user;
	}

	// eslint-disable-next-line unused-imports/no-unused-vars
	setCookie(res, jwt: JwtRefreshTokenEntity) {
		// res.cookie('jwt', jwt.token, {
		//   domain: 'localhost',
		//   sameSite: 'lax',
		//   expires: jwt.expirationDate,
		// });
	}
}
