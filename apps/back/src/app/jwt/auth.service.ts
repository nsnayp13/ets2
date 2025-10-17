import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import * as bcrypt from 'bcrypt';
import { JwtService } from './jwt.service';
import { AccountEntity, PartnerEntity, SessionService } from '@ets/service';
import { InjectQueue } from '@nestjs/bullmq';
import { BULL_QUEUES, WORKERS_PROCESS_NAMES } from '@ets/config';
import { Queue } from 'bullmq';
import { SignInDto, SignUpDto } from '../api/auth/swagger/auth.swagger';

@Injectable()
export class AuthService {
	constructor(
		private readonly em: EntityManager,
		private jwtService: JwtService,
		private readonly sessionService: SessionService,
		@InjectQueue(BULL_QUEUES.ACCOUNT) private accountQueue: Queue,
		@InjectQueue(BULL_QUEUES.NOTIFICATIONS) private notificationsQueue: Queue,
	) {}

	async signin(signInDto: SignInDto, deviceName: string | null = null, ip: string | null = null) {
		const { email, password } = signInDto;
		const account = await this.em.getRepository(AccountEntity).findOne({ email });
		if (!account) {
			throw new UnauthorizedException();
		}
		const hashedPassword = account.password;
		const isPasswordMatch = await bcrypt.compare(password, hashedPassword);
		if (!isPasswordMatch) throw new UnauthorizedException('Неверный логин или пароль');

		return await this.jwtService.pairCreate(account, deviceName, ip);
	}

	async signup(signUpDto: SignUpDto): Promise<void> {
		const { email, phone, departmentId } = signUpDto;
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

		// Генерируем пароль сразу
		const plainPassword = this.generatePassword();
		const saltRounds = 10;
		const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);

		account = await this.create(email, phone, department);
		account.password = hashedPassword;

		await this.em.persistAndFlush(account);

		// Отправляем приветственное письмо с паролем сразу
		await this.sendWelcomeEmail(account.email, plainPassword);

		// Отправляем задачу ответственному менеджеру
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
	}

	async requestPasswordChange(email: string): Promise<void> {
		const account = await this.em.getRepository(AccountEntity).findOne({ email });

		if (!account) {
			throw new HttpException('Аккаунт не найден', 404);
		}

		// Защита от спама: проверяем, не прошло ли меньше минуты с последней отправки
		if (account.verificationCodeExpiresAt) {
			const now = new Date();
			const lastSent = new Date(account.verificationCodeExpiresAt.getTime() - 15 * 60 * 1000);
			const timeSinceLastSent = now.getTime() - lastSent.getTime();
			const oneMinuteInMs = 60 * 1000;

			if (timeSinceLastSent < oneMinuteInMs) {
				const secondsLeft = Math.ceil((oneMinuteInMs - timeSinceLastSent) / 1000);
				throw new HttpException(
					`Пожалуйста, подождите ${secondsLeft} секунд перед повторной отправкой`,
					429,
				);
			}
		}

		// Генерируем код подтверждения
		const verificationCode = this.generateVerificationCode();
		account.verificationCode = verificationCode;
		account.verificationCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

		await this.em.persistAndFlush(account);

		// Отправляем код на email
		await this.sendVerificationEmail(account.email, verificationCode);
	}

	async logout(sessionId: number): Promise<void> {
		await this.sessionService.invalidateSession(sessionId);
	}

	async confirmPasswordChange(email: string, code: string): Promise<void> {
		const account = await this.em.getRepository(AccountEntity).findOne({ email });

		if (!account) {
			throw new HttpException('Аккаунт не найден', 404);
		}

		if (!account.verificationCode || !account.verificationCodeExpiresAt) {
			throw new HttpException('Код подтверждения не найден', 400);
		}

		if (account.verificationCodeExpiresAt < new Date()) {
			throw new HttpException('Код подтверждения истек', 400);
		}

		if (account.verificationCode !== code) {
			throw new HttpException('Неверный код подтверждения', 400);
		}

		// Генерируем новый пароль
		const plainPassword = this.generatePassword();
		const saltRounds = 10;
		const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);
		account.password = hashedPassword;

		// Очищаем код подтверждения
		account.verificationCode = null;
		account.verificationCodeExpiresAt = null;
		await this.em.persistAndFlush(account);

		// Отправляем письмо с новым паролем
		await this.sendPasswordChangedEmail(account.email, plainPassword);
	}

	private async sendVerificationEmail(email: string, code: string): Promise<void> {
		try {
			await this.notificationsQueue.add(
				WORKERS_PROCESS_NAMES.EMAIL_VERIFICATION_CODE,
				{
					email,
					title: 'Подтверждение email',
					content: `
						<h2>Код подтверждения</h2>
						<p>Ваш код подтверждения: <strong style="font-size: 24px; letter-spacing: 2px;">${code}</strong></p>
						<p>Код действителен в течение 15 минут.</p>
					`,
				},
				{
					removeOnComplete: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 1000 },
				},
			);
			console.log(`Verification code sent to ${email}`);
		} catch (error) {
			console.error(`Failed to send verification code to ${email}:`, error);
			throw new HttpException('Не удалось отправить код подтверждения', 500);
		}
	}

	private async sendWelcomeEmail(email: string, plainPassword: string): Promise<void> {
		try {
			await this.notificationsQueue.add(
				WORKERS_PROCESS_NAMES.WELCOME_EMAIL_WITH_PASSWORD,
				{
					email,
					password: plainPassword,
					title: 'Добро пожаловать! Ваши данные для входа',
					content: `
						<h2>Регистрация успешно завершена!</h2>
						<p>Теперь вы можете войти в систему.</p>
						<p><strong>Пароль:</strong> <span style="font-size: 18px; letter-spacing: 1px; font-family: monospace;">${plainPassword}</span></p>
					`,
				},
				{
					removeOnComplete: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 1000 },
				},
			);
			console.log(`Welcome email sent to ${email}`);
		} catch (error) {
			console.error(`Failed to send welcome email to ${email}:`, error);
		}
	}

	private async sendPasswordChangedEmail(email: string, plainPassword: string): Promise<void> {
		try {
			await this.notificationsQueue.add(
				WORKERS_PROCESS_NAMES.WELCOME_EMAIL_WITH_PASSWORD,
				{
					email,
					password: plainPassword,
					title: 'Ваш пароль изменен',
					content: `
						<h2>Пароль успешно изменен</h2>
						<p>Ваш новый пароль: ${plainPassword}</p>
					`,
				},
				{
					removeOnComplete: { count: 100 },
					attempts: 3,
					backoff: { type: 'exponential', delay: 1000 },
				},
			);
			console.log(`Password changed email sent to ${email}`);
		} catch (error) {
			console.error(`Failed to send password changed email to ${email}:`, error);
		}
	}

	private generatePassword(): string {
		const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
		let password = '';
		for (let i = 0; i < 8; i++) {
			password += chars.charAt(Math.floor(Math.random() * chars.length));
		}
		return password;
	}

	private generateVerificationCode(): string {
		return Math.floor(100000 + Math.random() * 900000).toString();
	}

	private async create(
		email: string,
		phone: number,
		partner: PartnerEntity,
	): Promise<AccountEntity> {
		const user = new AccountEntity();
		user.email = email;
		user.phone = phone;
		user.branch.id = partner.id;

		return user;
	}
}
