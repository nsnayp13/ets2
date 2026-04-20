export const environment = {
	production: false,
	host: 'http://localhost:5000',
	// В dev запросы идут на тот же хост (5000), прокси переправляет /api на бэкенд (3000)
	apiUrl: 'http://localhost:3000/api',
	apiUrlSsr: 'http://localhost:3000/api',
	apiUrlETS: 'https://api.etsgroup.ru/api',
	apiUrlImages: 'https://siteapi.etsgroup.ru',
	/** URL Bull Board для ссылок на задачи в очереди PRICELIST_UPLOADS */
	bullBoardUrl: 'http://10.0.20.150:30081',
	/** База тонкого клиента 1С КА (как в форме прайс-листа) */
	onecKaWwwBaseUrl: 'http://10.0.20.167/ka_www',
	/** Портал Битрикс24 для ссылок на сделки, без завершающего `/` */
	bitrix24PortalBaseUrl: 'https://etc.bitrix24.ru',
};
