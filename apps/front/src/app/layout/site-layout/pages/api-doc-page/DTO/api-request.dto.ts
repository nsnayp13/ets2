/**
 * Обёртка каждого запроса к API (v1.3).
 * Все методы — POST, Content-Type: application/json.
 *
 * signature = md5(JSON.stringify(params) + accessToken + secretKey)
 */
export interface ApiRequestDto<T = Record<string, unknown> | null> {
	accessToken: string;
	api_version: '1.3';
	params: T;
	signature: string;
}
