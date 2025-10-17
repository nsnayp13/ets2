import { applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsNumber, IsString, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Trim } from '../../../decorators/trim.decorator';

export class SignInDto {
	@ApiProperty({
		example: 'ivanov@etsgroup.ru',
		type: 'string',
		description: 'email',
		required: true,
	})
	@Trim()
	@IsEmail({}, { message: 'Некорректный формат email' })
	email: string;

	@ApiProperty({ example: 'PassWord12', type: 'string', description: 'password', required: true })
	@Trim()
	@IsString()
	password: string;
}

export class SignUpDto {
	@ApiProperty({
		example: 'ivanov@etsgroup.ru',
		type: 'string',
		description: 'email',
		required: true,
	})
	@Trim()
	@IsEmail({}, { message: 'Некорректный формат email' })
	email: string;

	@ApiProperty({ example: '9997771122', type: 'number', description: 'phone', required: true })
	@Trim()
	@IsNumber()
	@Matches(/^\+?[0-9]{10,11}$/, {
		message: 'Телефон должен содержать 10 или 11 цифр',
	})
	@Transform(({ value }) => {
		let phoneStr = value.toString().replace(/^\+/, '');

		if (phoneStr.length === 10) {
			phoneStr = '7' + phoneStr;
		} else if (phoneStr.length === 11 && phoneStr.startsWith('8')) {
			phoneStr = '7' + phoneStr.substring(1);
		} else {
			throw new Error('Недопустимый формат номера телефона');
		}

		const number = parseInt(phoneStr, 10);
		if (isNaN(number)) {
			throw new Error('Недопустимый номер телефона');
		}
		return number;
	})
	phone: number;

	@ApiProperty({ example: '1', type: 'number', description: 'Id подразделения', required: true })
	@IsNumber()
	departmentId: number;
}

export class RequestPasswordChangeDto {
	@ApiProperty({
		example: 'ivanov@etsgroup.ru',
		type: 'string',
		description: 'Email адрес',
		required: true,
	})
	@Trim()
	@IsEmail({}, { message: 'Некорректный формат email' })
	email: string;
}

export class ConfirmPasswordChangeDto {
	@ApiProperty({
		example: 'ivanov@etsgroup.ru',
		type: 'string',
		description: 'Email адрес',
		required: true,
	})
	@Trim()
	@IsEmail({}, { message: 'Некорректный формат email' })
	email: string;

	@ApiProperty({
		example: '123456',
		type: 'string',
		description: 'Код подтверждения (6 цифр)',
		required: true,
	})
	@Trim()
	@IsString()
	@Matches(/^[0-9]{6}$/, {
		message: 'Код должен содержать 6 цифр',
	})
	code: string;
}

export const AuthSwagger = {
	controller: () => applyDecorators(ApiTags('auth')),

	signin: () =>
		applyDecorators(
			ApiOperation({ summary: 'Вход в систему' }),
			ApiBody({
				type: SignInDto,
				description: 'Логопас',
			}),
			ApiResponse({
				status: 201,
				description: 'Токен',
				type: String,
			}),
			ApiResponse({
				status: 405,
				description: 'Исключение в переданных данных',
				type: String,
				example: '',
			}),
			ApiResponse({
				status: 401,
				description: 'Авторизация не пройдена',
				type: String,
			}),
		),

	signup: () =>
		applyDecorators(
			ApiOperation({
				summary: 'Регистрация пользователя',
				description:
					'Пароль генерируется автоматически и отправляется на email после подтверждения',
			}),
			ApiBody({
				type: SignUpDto,
				description: 'Данные для регистрации',
			}),
			ApiResponse({
				status: 201,
				description: 'Аккаунт создан, код подтверждения отправлен на email',
			}),
		),

	refreshToken: () =>
		applyDecorators(
			ApiBearerAuth(),
			ApiOperation({ summary: 'Обновить токен доступа' }),
			ApiResponse({
				status: 200,
				description: 'Новый токен доступа',
				schema: {
					type: 'object',
					properties: {
						accessToken: {
							type: 'string',
							example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
						},
					},
				},
			}),
		),

	testHeaders: () =>
		applyDecorators(
			ApiOperation({ summary: 'Тест заголовков' }),
			ApiResponse({
				status: 200,
				description: 'Заголовки залогированы в консоль',
				schema: {
					type: 'object',
					properties: {
						message: {
							type: 'string',
							example: 'Headers logged to console',
						},
						accountId: {
							type: 'string',
							example: '12345',
						},
						allHeaders: {
							type: 'object',
							additionalProperties: true,
						},
					},
				},
			}),
		),

	requestPasswordChange: () =>
		applyDecorators(
			ApiOperation({ summary: 'Запросить смену пароля (отправить код на email)' }),
			ApiBody({
				type: RequestPasswordChangeDto,
				description: 'Email для смены пароля',
			}),
			ApiResponse({
				status: 200,
				description: 'Код подтверждения отправлен на email',
			}),
			ApiResponse({
				status: 404,
				description: 'Аккаунт не найден',
			}),
			ApiResponse({
				status: 429,
				description: 'Слишком частые запросы',
			}),
		),

	confirmPasswordChange: () =>
		applyDecorators(
			ApiOperation({
				summary: 'Подтвердить смену пароля кодом',
				description: 'После подтверждения новый пароль будет отправлен на email',
			}),
			ApiBody({
				type: ConfirmPasswordChangeDto,
				description: 'Email и код подтверждения',
			}),
			ApiResponse({
				status: 200,
				description: 'Пароль изменен, новый пароль отправлен на email',
			}),
			ApiResponse({
				status: 400,
				description: 'Неверный код или код истек',
			}),
			ApiResponse({
				status: 404,
				description: 'Аккаунт не найден',
			}),
		),

	logout: () =>
		applyDecorators(
			ApiBearerAuth(),
			ApiOperation({
				summary: 'Выход из системы',
				description: 'Удаляет текущую сессию, делая токены недействительными',
			}),
			ApiResponse({
				status: 200,
				description: 'Успешный выход из системы',
			}),
			ApiResponse({
				status: 401,
				description: 'Неавторизован или сессия невалидна',
			}),
		),
};
