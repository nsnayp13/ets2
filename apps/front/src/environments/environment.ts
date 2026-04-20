export const environment = {
	production: false,
	host: 'http://localhost:5000',
	apiUrl: 'http://localhost:3000/api',
	apiUrlSsr: 'http://localhost:3000/api', // Для dev окружения тот же localhost
	apiUrlETS: 'https://api.etsgroup.ru/api',
	apiUrlImages: 'https://siteapi.etsgroup.ru',
	/** URL Bull Board для ссылок на задачи в очереди PRICELIST_UPLOADS */
	bullBoardUrl: 'http://localhost:3022',
	/** База тонкого клиента 1С КА (как в форме прайс-листа), без завершающего `/` */
	onecKaWwwBaseUrl: 'http://10.0.20.167/ka_www',
	/** Портал Битрикс24 для ссылок на сделки (`/crm/deal/details/{id}/`), без завершающего `/` */
	bitrix24PortalBaseUrl: 'https://etc.bitrix24.ru',
};
