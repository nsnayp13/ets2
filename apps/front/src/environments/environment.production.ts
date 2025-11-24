export const environment = {
	production: true,
	apiUrl: 'https://api.etsgroup.ru/api',
	apiUrlSsr: 'http://ets-back-service:3000/api', // Внутренний адрес для SSR в k3s (имя сервиса из ingress)
	apiUrlImages: 'https://siteapi.etsgroup.ru',
	hasuraGraphqlUrl: 'http://10.0.20.150:30085/v1/graphql',
	hasuraAdminSecret: 'ejsfnjfJWd734JhbGC3k90kcA',
};
