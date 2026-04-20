export const environment = {
	production: true,
	host: 'https://api.etsgroup.ru',
	apiUrl: 'https://api.etsgroup.ru/api',
	apiUrlSsr: 'http://ets-back-service:3000/api', // Внутренний адрес для SSR в k3s (короткое имя, оба сервиса в default namespace)
	apiUrlImages: 'https://siteapi.etsgroup.ru',
	/** URL Bull Board для ссылок на задачи в очереди PRICELIST_UPLOADS */
	bullBoardUrl: 'http://10.0.20.150:30081',
	/** База тонкого клиента 1С КА (как в форме прайс-листа) */
	onecKaWwwBaseUrl: 'http://10.0.20.167/ka_www',
	/** Портал Битрикс24 для ссылок на сделки, без завершающего `/` */
	bitrix24PortalBaseUrl: 'https://etc.bitrix24.ru',
};
