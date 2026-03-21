export const environment = {
	production: true,
	host: 'https://api.etsgroup.ru',
	apiUrl: 'https://api.etsgroup.ru/api',
	apiUrlSsr: 'http://ets-back-service:3000/api', // Внутренний адрес для SSR в k3s (короткое имя, оба сервиса в default namespace)
	apiUrlImages: 'https://siteapi.etsgroup.ru',
	hasuraGraphqlUrl: 'http://10.0.20.150:30085/v1/graphql',
	hasuraAdminSecret: 'ejsfnjfJWd734JhbGC3k90kcA',
	/** URL Bull Board для ссылок на задачи в очереди PRICELIST_UPLOADS */
	bullBoardUrl: 'http://10.0.20.150:30081',
};
