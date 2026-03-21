export const environment = {
	production: false,
	host: 'http://localhost:5000',
	apiUrl: 'http://localhost:3000/api',
	apiUrlSsr: 'http://localhost:3000/api', // Для dev окружения тот же localhost
	apiUrlETS: 'https://api.etsgroup.ru/api',
	apiUrlImages: 'https://siteapi.etsgroup.ru',
	hasuraGraphqlUrl: 'http://localhost:8080/v1/graphql',
	hasuraAdminSecret: 'ejsfnjfJWd734JhbGC3k90kcA',
	/** URL Bull Board для ссылок на задачи в очереди PRICELIST_UPLOADS */
	bullBoardUrl: 'http://localhost:3022',
};
