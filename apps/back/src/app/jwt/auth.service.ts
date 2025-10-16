import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';

import { EntityManager } from '@mikro-orm/postgresql';
import * as bcrypt from 'bcrypt';

import { JwtService } from './jwt.service';
import { AccountEntity, JwtRefreshTokenEntity, DepartmentEntity } from '@ets/service';
import { InjectQueue } from '@nestjs/bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Queue } from 'bullmq';

@Injectable()
export class AuthService {
	constructor(
		private readonly em: EntityManager,
		private jwtService: JwtService,
		@InjectQueue(BULL_QUEUES.ACCOUNT) private accountQueue: Queue,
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
		const department = await this.em.getRepository(DepartmentEntity).findOne(departmentId);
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

		try {
			await this.accountQueue.add(
				'registration',
				{ payload: { accountId: account.id } },
				{
					removeOnComplete: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 1000 },
				},
			);
			console.log(`Task added for new account: ${account.id}`);
		} catch (error) {
			console.error(`Failed to add task for account ${account.id}:`, error);
		}

		const tokens = await this.jwtService.pairCreate(account);
		return { ...tokens };
	}

	private async create(
		email: string,
		phone: number,
		password: string,
		partner: DepartmentEntity,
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
