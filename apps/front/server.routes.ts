import { ServerRoute, RenderMode } from '@angular/ssr';

/**
 * Конфигурация серверных роутов для Angular SSR
 * Роуты admin, auth, layout/admin, layout/manager/** (редирект в admin) и layout/profile/** рендерятся на клиенте.
 * Запросы на этих страницах зависят от Account-Id и не кэшируются.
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
		path: 'layout/profile/**',
		renderMode: RenderMode.Client,
	},
	{
		path: 'layout/manager/**',
		renderMode: RenderMode.Client,
	},
	{
		path: '**',
		renderMode: RenderMode.Server,
	},
];
