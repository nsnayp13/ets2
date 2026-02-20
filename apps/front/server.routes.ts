import { ServerRoute, RenderMode } from '@angular/ssr';

/**
 * Конфигурация серверных роутов для Angular SSR
 * Роуты admin, auth и layout/old-layout исключены из SSR и рендерятся на клиенте
 * Все остальные роуты обрабатываются через SSR
 */
export const serverRoutes: ServerRoute[] = [
	{
		path: 'admin/procenki/**',
		renderMode: RenderMode.Client,
	},
	{
		path: 'admin/**',
		renderMode: RenderMode.Client,
	},
	{
		path: 'auth/**',
		renderMode: RenderMode.Client,
	},
	{
		path: 'layout/admin/**',
		renderMode: RenderMode.Client,
	},
	{
		path: '**',
		renderMode: RenderMode.Server,
	},
];
