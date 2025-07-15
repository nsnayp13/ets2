import * as fs from 'fs';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ProductService } from '../product/product.service';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CreateRequestContext, EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { AvitoAdsEntity } from './avito-ads.entity';
import { ProductEntity } from '../product/product.entity';
import { PartnerEntity } from '../department/partner.entity';
import { AvitoLocationsEntity } from './avito-locations.entity';
import { Cron, CronExpression } from '@nestjs/schedule';

type AVITO_ADS = {
	AvitoId: string;
	Id: string;
	Originality: string;
	AvitoDateEnd?: string;
	Title: string;
	Brand: string;
	Technic: string;
	CompanyName: string;
	ContactMethod: string;
	GoodsType: string;
	Address: string;
	Condition: string;
	ImageUrls: string;
	ListingFee: string;
	Availability: string;
	OEM: string;
	AdType: string;
	SparePartType: string;
	EMail: string;
	AvitoStatus?: string;
	ContactPhone: string;
	Category: string;
	Price: string;
	Description: string;
	TypeID: string;
	TechnicSparePartType: string;
	ProductType: string;
	Stock: string;
};

type AVITO_ADS_EXT = AVITO_ADS & {
	ets: any;
};

// const REDIS_KEY_AVITO_TABLE = 'REDIS_KEY_AVITO_TABLE';
// const REDIS_KEY_AVITO_CALLS = 'REDIS_KEY_AVITO_CALLS';

@Injectable()
export class AvitoService implements OnApplicationBootstrap {
	private logger = new Logger(AvitoService.name);

	constructor(
		private em: EntityManager,
		private productService: ProductService,
		@InjectRepository(AvitoAdsEntity) private adsRepo: EntityRepository<AvitoAdsEntity>,
		@InjectRepository(AvitoLocationsEntity)
		private locationsRepo: EntityRepository<AvitoLocationsEntity>,
		@InjectRepository(ProductEntity) private productRepo: EntityRepository<ProductEntity>,
		@InjectRepository(PartnerEntity) private partnerRepo: EntityRepository<PartnerEntity>,
	) {}

	private token!: string;

	@Cron(CronExpression.EVERY_DAY_AT_9AM)
	@CreateRequestContext()
	async uploadFile(part = 0) {
		// const departmentAddresses = [
		// 	{
		// 		id: 1,
		// 		address:
		// 			'Московская область, г/о Домодедово, деревня Шестово, строение 85 корпус 1',
		// 	},
		// 	{ id: 13, address: 'г. Ростов-на-Дону, ул. Каяни д15в' },
		// 	{ id: 4, address: 'г. Екатеринбург, ул.Шефская 1Б' },
		// 	{ id: 5, address: 'г. Красноярск, улица Кардачинская, дом 4' },
		// 	{ id: 7, address: 'г. Новосибирск, ул Петухова 27/3, склад 2' },
		// 	{ id: 17, address: 'г. Челябинск, 2ая Потребительская 32' },
		// 	{ id: 15, address: 'г. Новокузнецк, ул. Шебелинская, 18/4' },
		// 	{ id: 11, address: 'г. Казань Поперечно-Ноксинская улица, 5 корп.8, ворота 11' },
		// 	{ id: 9, address: 'г. Краснодар, посёлок Индустриальный Евдокимовская улица, 141/1' },
		// 	{ id: 16, address: 'г. Набережные Челны, ул. Моторная, 4' },
		// 	{ id: 8, address: 'г. Хабаровск, ул. Карла Маркса, 176/2' },
		// ];
		//
		// const departmentContacts = [
		// 	{ id: 1, manager: '', phone: '74952152355' },
		// 	{ id: 13, manager: '', phone: '74952152355' },
		// 	{ id: 4, manager: '', phone: '74952152355' },
		// 	{ id: 5, manager: '', phone: '74952152355' },
		// 	{ id: 7, manager: '', phone: '74952152355' },
		// 	{ id: 17, manager: '', phone: '74952152355' },
		// 	{ id: 15, manager: '', phone: '74952152355' },
		// 	{ id: 11, manager: '', phone: '74952152355' },
		// 	{ id: 9, manager: '', phone: '74952152355' },
		// 	{ id: 16, manager: '', phone: '74952152355' },
		// 	{ id: 8, manager: '', phone: '74952152355' },
		// ];

		const rowData = await this.em.execute(`select *
                                           from avito_report
                                           order by product_id, location_id limit 50000
                                           offset ${part}*50000`);

		const locations = await this.locationsRepo.findAll();
		// rowData = rowData.filter(
		// 	i =>
		// 		i.price > 0 &&
		// 		i.rival_main_offer_product_count <= 1 &&
		// 		[
		// 			'WIRKSAM',
		// 			'ER',
		// 			'ZF',
		// 			'KACMAZLAR',
		// 			'KS',
		// 			'SACHS',
		// 			'HAMMER',
		// 			'CEI',
		// 			'PARTUM',
		// 			'MAHLE',
		// 			'BF',
		// 			'NURAL',
		// 			'MIBA',
		// 			'OE GERMANY',
		// 			'SINOTRUK',
		// 		].includes(i.code),
		// );
		this.logger.debug(rowData.length);

		const dataToFile: AVITO_ADS_EXT[] = [];
		// const dataToSave: AVITO_ADS_EXT[] = [];

		for (const ads of rowData) {
			// console.log(row);

			//for (const departmentId of departmentContacts) {
			//const departmentId = department.id;
			// const address = departmentAddresses.find(a => a.id === ads.department_id)?.address;
			// const phone = departmentContacts.find(a => a.id === ads.department_id)?.phone;

			//if (address) {
			// if (row.code === 'ER') {
			// 	row.code = 'Euroricambi';
			// } else if (row.code === 'KS') {
			// 	row.code = 'Kolbenschmidt';
			// } else if (!['ZF', 'BF'].includes(row.code)) {
			// 	row.code = capitalizeFirstLetter(row.code);
			// }
			const setBrands = new Set();
			const setOems = new Set();

			//this.logger.debug(ads);

			ads?.agg_crosses?.split(',').map((r: string) => {
				const brandOem = r.split('|');
				setBrands.add(brandOem[0]);
				setOems.add(brandOem[1]);
			});

			const descriptionBrands = Array.from(setBrands).join(', ');
			const descriptionOems = Array.from(setOems).join(', ');

			const description = `Производитель: ${descriptionBrands}
          Номера замен: ${descriptionOems}
          Получить данный товар можно самовывозом с одного из наших складов, либо заказать доставку:
        1️⃣ Московская область, г/о Домодедово, деревня Шестово, строение 85 корпус 1
        2️⃣ г. Ростов-на-Дону, ул. Каяни д15в
        3️⃣ г. Екатеринбург, ул.Шефская 1Б
        4️⃣ г. Красноярск, улица Кардачинская, дом 4
        5️⃣ г. Новосибирск, ул Петухова 27/3, склад 2
        6️⃣ г. Челябинск, 2ая Потребительская 32
        7️⃣ г. Новокузнецк, ул. Шебелинская, 18/4
        8️⃣ г. Казань Поперечно-Ноксинская улица, 3
        9️⃣ г. Краснодар посёлок, Индустриальный Евдокимовская улица, 141/1
        1️⃣0️⃣ г. Набережные Челны, ул. Моторная, 4
        1️⃣1️⃣ г. Хабаровск, ул. Карла Маркса, 176/5

        ❗Указана Оптовая цена на данный товар, при закупке от 100 000 рублей. При покупке на меньшую сумму, цена будет Розничная - назовет Вам менеджер при общении в чате или по телефону.

        Обращаем Ваше внимание, что данный товар может временно отсутствовать на складе из-за высокой покупательской активности. В таком случае мы  гарантируем доставку позиции по цене, зафиксированной на момент  оформления вашего заказа. О сроках поставки такого товара, Вас своевременно  проинформирует менеджер.

        ⭐ Работать с нами надежно и выгодно! ⭐
        ✔️Быстрая обработка заказов
        ✔️Консультирование клиентов и индивидуальный подход
        ✔️Гибкая система скидок
        ✔️Бонусная программа и специальные акции для постоянных клиентов
        ✔️Доступ к каталогам на сайте
        ✔️ Самый широкий ассортимент в постоянном наличии по деталям трансмиссии в РФ
        ✔️ Подберем запчасти в соответствии с вашими финансовыми возможностями
        ✔️ Оперативное решение с обоснованным возвратом товаров
        ✔️ Гарантии качества и сертифицированная продукция
        ✔️ Работаем по всей территории РФ
        🚛 Возможна срoчная дocтавка по Москве
        ✈ Возможна срочная авиа доставка по Poссии
        ✔️ Предлагаем услуги СЕТИ собственных сервисов по ремонту КПП (MAN, DAF, IVECO, МАЗ, КАМАЗ, RENAULT, SCANIA, MERCEDES)
        ❤️Добавьте наши объявления в ИЗБРАННОЕ
        ☎️Звоните нам - если Вам нужны любые трансмиссионные запчасти для грузовиков и спецтехники!
        Мы обязательно подберем нужную запчасть быстро и по привлекательной цене.
        ✅Еще больше предложений на нашем сайте
        ✔️ Бесплатная доставка в регионы
        ✔️ Отсрочка платежа
        ✔️ Организациям приятные бонусы

        Нас ищут по этим словам: запчасти для грузовиков, автозапчасти для грузовиков, запчасти для грузовых автомобилей, автозапчасти для грузовых, запчасти для китайских грузовиков, автозапчасти для грузовых автомобилей, магазин запчастей для грузовиков, магазин автозапчастей для грузовых, запчасти для грузовых авто, магазин автозапчастей для грузовых автомобилей,
купить запчасти для грузовиков
        `;

			const date = new Date();
			date.setDate(date.getDate() + 30);

			let price = 0;

			if (ads.type === 'uniq') {
				price = +ads.price * 1.3;
			} else if (ads.type === 'ercontract') {
				price = +ads.price * 1.05;
			} else if (ads.type === 'partum') {
				price = +ads.price * 1.05;
			} else if (ads.type === 'unmarketable') {
				price = +ads.price;
			}
			const newAds: AVITO_ADS_EXT = {
				ets: ads.type,
				AvitoId: ads.avito_id > 0 ? ads.avito_id : '',
				Id: `${ads.product_id}_${ads.location_id}`,
				Originality: '',
				AvitoDateEnd: date.toJSON(),
				Title: `${ads.oem} ${ads.code} ${ads.name}`,
				Brand: ads.code,
				Technic: 'Грузовики',
				CompanyName: '',
				ContactMethod: 'По телефону',
				GoodsType: 'Запчасти',
				Address: locations.find(l => +l.id === +ads.location_id)?.name,
				Condition: 'Новое',
				ImageUrls: ads.agg_photos,
				ListingFee: 'Package',
				Availability: 'В наличии',
				OEM: ads.oem,
				AdType: 'Товар от производителя',
				EMail: 'marketing@etsgroup.ru',
				AvitoStatus: '',
				ContactPhone: '74952152355' as string,
				Category: 'Запчасти и аксессуары',
				Price: Math.round(price).toString(),
				Description: description,
				TypeID: '',
				SparePartType: 'Трансмиссия',
				TechnicSparePartType: 'Детали КПП',
				ProductType: 'Для грузовиков и спецтехники',
				Stock: '*',
			};

			dataToFile.push(newAds);
		}
		//}
		this.logger.debug(dataToFile.length);

		let csvBody = Object.keys(dataToFile[0]).join(',') + '\n';
		csvBody += dataToFile
			.map(row =>
				Object.values(row)
					.map((col: any) => `"${col ? col?.toString().replace('"', '') : ''}"`)
					.join(','),
			)
			.join('\n');
		fs.writeFileSync(
			`/mnt/3data-nas/callrecords/media/avito/avitoLoad${part}.csv`,
			csvBody,
			'utf-8',
		);
		//fs.writeFileSync('/Users/nsnayp/avitoLoad111111.csv', csvBody, 'utf-8');

		//await this.loadFile();

		const c = await this.em.execute(`select count(*)
                                     from avito_report `);

		this.logger.debug(`end ${part}, total - ${c[0].count}`);

		if ((part + 1) * 50000 < c[0].count) {
			return await this.uploadFile(part + 1);
		}
		await this.loadFile();
		return true;
	}

	onApplicationBootstrap(): any {
		//this.loadFile();
		//this.uploadFile();
		//this.avitoCheckLoad();
	}

	async getToken() {
		//const AVITO_TOKEN_KEY = 'AVITO_TOKEN_KEY';

		let token = this.token;
		const profile = await this.getProfile(token as string);
		const getTokenAvito = async () => {
			const res = await fetch('https://api.avito.ru/token', {
				method: 'POST',
				body: 'grant_type=client_credentials&client_id=W4hZnx3FeJG4ecRIAeyB&client_secret=rRchI0k1VpMy8k7nODRNBtbjjtkaghGLVNhU52pY',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded',
				},
			});
			const data = await res.json();

			return data?.access_token;
		};

		if (profile?.result?.status === false || !token) {
			token = await getTokenAvito();
			if (!token) {
				throw new Error('token undefined');
			}
			this.token = token;
		}
		console.log('token avito', token);
		return token;
	}

	//
	// async avitoItems() {
	// 	const redisService = container.resolve(RedisService);
	// 	const redisData = await redisService.get(REDIS_KEY_AVITO_TABLE);
	// 	const savedData: AVITO_ADS_EXT[] = redisData ? JSON.parse(redisData) : [];
	//
	// 	return savedData.map((i: any) => {
	// 		i.id = i.Id;
	// 		return i;
	// 	});
	// }
	//
	async getProfile(token: string) {
		const res = await fetch('https://api.avito.ru/autoload/v1/profile', {
			method: 'GET',
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
		});
		return await res.json();
	}

	//
	async avitoLastUpload() {
		const token = await this.getToken();
		const lastUploads = await this.getLastUploads(token);
		return lastUploads.reports[0];
	}

	// async getCalls() {
	// 	const redisService = container.resolve(RedisService);
	// 	const redisData = await redisService.get(REDIS_KEY_AVITO_CALLS);
	// 	const savedData: any[] = redisData ? JSON.parse(redisData) : [];
	// 	const token = await this.getToken();
	// 	const calls = (await this.loadCalls(token)).calls;
	// 	// console.log(calls);
	// 	calls.map((call: any) => {
	// 		if (!savedData.find(c => c.callId === call.callId)) {
	// 			savedData.push(call);
	// 		}
	// 	});
	// 	await redisService.set(REDIS_KEY_AVITO_CALLS, JSON.stringify(savedData));
	// 	try {
	// 		fs.writeFileSync(
	// 			'/mnt/3data/callrecords/media/avito/avitoCalls.json',
	// 			JSON.stringify(savedData),
	// 			'utf-8',
	// 		);
	// 	} catch {
	// 		console.log('err');
	// 	}
	//
	// 	return savedData;
	// }
	//
	// async loadCalls(token: string) {
	// 	// Вспомогательные функции для работы с датами
	// 	const getStartOfMonth = (date: Date): Date => {
	// 		return new Date(date.getFullYear(), date.getMonth(), 1);
	// 	};
	// 	const getEndOfMonth = (date: Date): Date => {
	// 		return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
	// 	};
	// 	const getPreviousMonth = (date: Date): Date => {
	// 		return new Date(date.getFullYear(), date.getMonth() - 1, 1);
	// 	};
	//
	// 	const now = new Date();
	// 	const body = JSON.stringify({
	// 		dateTimeFrom: getStartOfMonth(getPreviousMonth(now)).toISOString(),
	// 		dateTimeTo: getEndOfMonth(now).toISOString(),
	// 		limit: 100,
	// 		offset: 0,
	// 	});
	// 	console.log(body);
	// 	const res = await fetch('https://api.avito.ru/calltracking/v1/getCalls/', {
	// 		method: 'POST',
	// 		headers: {
	// 			Authorization: `Bearer ${token}`,
	// 			'Content-Type': 'application/json',
	// 		},
	// 		body,
	// 	});
	// 	return await res.json();
	// }
	//
	async loadFile() {
		const token = await this.getToken();
		const res = await fetch('https://api.avito.ru/autoload/v1/upload', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
		});
		this.logger.debug(JSON.stringify(res.json()));
		this.logger.debug(`end`);
		return;
	}

	//
	async getLastUploads(token: string) {
		const res = await fetch('https://api.avito.ru/autoload/v2/reports', {
			method: 'GET',
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
		});
		return await res.json();
	}

	//
	async getUploadItems(
		token: string,
		uploadId: string,
		itemIds: string[],
		page = 0,
		items: any[] = [],
	) {
		const itemIds100 = Array.from(itemIds).splice(page * 100, 100);
		const pages = Math.floor(itemIds.length / 100);
		this.logger.debug(`page ${page}`);
		const res = await fetch(
			'https://api.avito.ru/autoload/v2/reports/items?query=' + itemIds100.join(','),
			{
				method: 'GET',
				headers: {
					Authorization: `Bearer ${token}`,
					'Content-Type': 'application/json',
				},
			},
		);
		const r = await res.json();
		items = [...items, ...r.items];
		if (pages > page) {
			items = await this.getUploadItems(token, uploadId, itemIds, page + 1, items);
		}

		return items;
	}

	//
	//@Cron(CronExpression.EVERY_DAY_AT_1PM)
	@CreateRequestContext()
	async avitoCheckLoad() {
		// const redisService = container.resolve(RedisService);
		const token = await this.getToken();
		// const redisData = await redisService.get(REDIS_KEY_AVITO_TABLE);
		//const savedData: AVITO_ADS_EXT[] = redisData ? JSON.parse(redisData) : [];

		const ads = await this.em
			.getRepository(AvitoAdsEntity)
			.find(
				{ location: { $in: [1, 1000, 1001, 1002] } },
				{ populate: ['product.brand', 'location'] },
			);

		const lastUpload = await this.avitoLastUpload();

		this.logger.debug(`lastUpload: ${JSON.stringify(lastUpload)}`);

		if (lastUpload.status === 'processing') {
			return false;
		} else if (lastUpload.status === 'success' || lastUpload.status === 'success_warning') {
			// this.logger.debug(`lastUpload: ${JSON.stringify(lastUpload)}`);

			const uploadItems = await this.getUploadItems(
				token,
				lastUpload.id,
				ads.map(i => {
					//this.logger.debug(`${i?.id} ${i?.product.id}_${i?.location?.id}`);
					return `${i.product.id}_${i.location.id}`;
				}),
			);

			if (uploadItems.length > 10) {
				for await (const i of uploadItems) {
					const foundAdsIndex = ads.findIndex(
						s => `${s.product.id}_${s.location.id}` === i.ad_id.toString(),
					);

					if (foundAdsIndex >= 0 && i.avito_id) {
						const foundAds = ads[foundAdsIndex];
						foundAds.avitoId = i.avito_id;
						this.em.persist(foundAds);
						ads.splice(foundAdsIndex, 1);
					} else if (foundAdsIndex < 0 && i.avito_id) {
						const ids = i.ad_id.split('_');
						const adsNew = new AvitoAdsEntity();
						adsNew.avitoId = i.avito_id;
						adsNew.price = i.price;
						adsNew.location = ids[1];
						adsNew.product = ids[0];
						adsNew.active = true;
						this.em.persist(adsNew);

						// this.logger.debug(`not found  ${i.ad_id} ${i.avito_id}`);
						// this.logger.debug(`not found  ${JSON.stringify(i)}`);
					} else {
						this.logger.debug(`no avito_id  ${JSON.stringify(i)}`);
					}
				}

				await this.em.flush();

				// const saved = await redisService.set(
				// 	REDIS_KEY_AVITO_TABLE,
				// 	JSON.stringify(savedData),
				// );
				// fs.writeFileSync(
				// 	'/mnt/3data/callrecords/media/avito/avitoAllAds.json',
				// 	JSON.stringify(savedData),
				// 	'utf-8',
				// );
			}
			this.logger.debug(`end`);
			return uploadItems;
		}
		return false;
	}
}
