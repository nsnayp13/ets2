import { ServerRoute, RenderMode } from '@angular/ssr';

/**
 * Конфигурация серверных роутов для Angular SSR
 * Используем '**' для покрытия всех роутов режимом Server
 * Это отключает пререндеринг для всех роутов, включая роуты с параметрами
 */
export const serverRoutes: ServerRoute[] = [
	{
		path: '**',
		renderMode: RenderMode.Server,
	},
];
