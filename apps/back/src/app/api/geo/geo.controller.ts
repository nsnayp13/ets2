import { Controller, Get, Req } from '@nestjs/common';
import { Request } from 'express';
import { GeoService, CityByIpResult } from './geo.service';

/**
 * Публичные эндпоинты для определения города и списка подразделений (сайт).
 * Без авторизации.
 */
@Controller('geo')
export class GeoController {
	constructor(private readonly geoService: GeoService) {}

	/**
	 * Определение города по IP (запасной вариант при отказе в геолокации).
	 */
	@Get('city-by-ip')
	async getCityByIp(@Req() req: Request): Promise<CityByIpResult> {
		const ip =
			(req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
			(req.headers['x-real-ip'] as string) ||
			req.socket?.remoteAddress ||
			'';
		return this.geoService.getCityByIp(ip);
	}

	/**
	 * Список подразделений для выбора города на сайте.
	 */
	@Get('departments')
	async getDepartments() {
		return this.geoService.getDepartmentsPublic();
	}
}
