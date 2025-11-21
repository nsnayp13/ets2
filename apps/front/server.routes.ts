import { ServerRoute, RenderMode } from '@angular/ssr';

/**
 * Конфигурация серверных роутов для Angular SSR
 * Роуты admin исключены из SSR и рендерятся на клиенте
 * Все остальные роуты обрабатываются через SSR
 */
export const serverRoutes: ServerRoute[] = [
	{
		path: 'admin/**',
		renderMode: RenderMode.Client,
	},
	{
		path: '**',
		renderMode: RenderMode.Server,
	},
];
