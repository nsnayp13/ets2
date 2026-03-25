import { Allow, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/**
 * Обёртка каждого запроса к внешнему API v1.3.
 * Все методы — POST, Content-Type: application/json.
 * signature = md5(JSON.stringify(params) + accessToken + secretKey)
 *
 * Важно: при глобальном ValidationPipe({ whitelist: true }) без декораторов
 * поля вырезаются — для params и api_version нужны @Allow() / @IsOptional().
 */
export class ApiRequestDto<T = Record<string, unknown> | null> {
	@IsString()
	@IsNotEmpty()
	accessToken!: string;

	@IsString()
	@IsNotEmpty()
	signature!: string;

	/** Объект параметров метода или null (без whitelist-удаления) */
	@Allow()
	params!: T;

	@IsString()
	@IsOptional()
	api_version?: string;
}
