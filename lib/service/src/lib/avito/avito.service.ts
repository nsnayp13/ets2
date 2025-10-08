import * as fs from 'fs';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CreateRequestContext, EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { AvitoLocationsEntity } from './avito-locations.entity';
import { OffersOutgoingRepository } from '../offer/offers-outgoing.repository';
import { firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';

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

@Injectable()
export class AvitoService implements OnApplicationBootstrap {
	private logger = new Logger(AvitoService.name);

	constructor(
		private em: EntityManager,
		@InjectRepository(AvitoLocationsEntity)
		private locationsRepo: EntityRepository<AvitoLocationsEntity>,
		private offersOutgoingRepository: OffersOutgoingRepository,
		private httpService: HttpService,
	) {}

	private token!: string;

	// Константа для статического описания
	private static readonly STATIC_DESCRIPTION = `Получить данный товар можно самовывозом с одного из наших складов, либо заказать доставку:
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

Обращаем Ваше внимание, что данный товар может временно отсутствовать на складе из-за высокой покупательской активности. В таком случае мы гарантируем доставку позиции по цене, зафиксированной на момент оформления вашего заказа. О сроках поставки такого товара, Вас своевременно проинформирует менеджер.

⭐ Работать с нами надежно и выгодно! ⭐
✔️ Быстрая обработка заказов
✔️ Консультирование клиентов и индивидуальный подход
✔️ Гибкая система скидок
✔️ Бонусная программа и специальные акции для постоянных клиентов
✔️ Доступ к каталогам на сайте
✔️ Самый широкий ассортимент в постоянном наличии по деталям трансмиссии в РФ
✔️ Подберем запчасти в соответствии с вашими финансовыми возможностями
✔️ Оперативное решение с обоснованным возвратом товаров
✔️ Гарантии качества и сертифицированная продукция
✔️ Работаем по всей территории РФ
🚛 Возможна срoчная дocтавка по Москве
✈ Возможна срочная авиа доставка по Poссии
✔️ Предлагаем услуги СЕТИ собственных сервисов по ремонту КПП (MAN, DAF, IVECO, МАЗ, КАМАЗ, RENAULT, SCANIA, MERCEDES)
❤️ Добавьте наши объявления в ИЗБРАННОЕ
☎️ Звоните нам - если Вам нужны любые трансмиссионные запчасти для грузовиков и спецтехники!
Мы обязательно подберем нужную запчасть быстро и по привлекательной цене.
✅ Еще больше предложений на нашем сайте
✔️ Бесплатная доставка в регионы
✔️ Отсрочка платежа
✔️ Организациям приятные бонусы

Нас ищут по этим словам: запчасти для грузовиков, автозапчасти для грузовиков, запчасти для грузовых автомобилей, автозапчасти для грузовых, запчасти для китайских грузовиков, автозапчасти для грузовых автомобилей, магазин запчастей для грузовиков, магазин автозапчастей для грузовых, запчасти для грузовых авто, магазин автозапчастей для грузовых автомобилей,
купить запчасти для грузовиков`;

	async onApplicationBootstrap() {
		//await this.makeFile();
	}

	@CreateRequestContext()
	async makeFile() {
		const BATCH_SIZE = 100;
		const locations = await this.locationsRepo.find(1000);

		const fileName = `nas/avito0.csv`;

		try {
			await fs.promises.unlink(fileName);
			this.logger.log(`Удален существующий файл ${fileName} для перезаписи`);
		} catch (error) {
			// Файл может не существовать, это нормально
			this.logger.debug(`Файл ${fileName} не существует, создаем новый ${error}`);
		}

		// Получаем общее количество продуктов для корректного завершения
		const totalProducts = await this.offersOutgoingRepository.count({
			priceList: { id: 1575 },
		});
		this.logger.log(`Всего продуктов для обработки: ${totalProducts}`);

		const csvHeader: string | null = null;
		const totalProcessed = 0;

		// Запускаем рекурсивную обработку
		await this.processBatch(
			0,
			BATCH_SIZE,
			locations,
			fileName,
			csvHeader,
			totalProcessed,
			totalProducts,
		);
		await this.loadFile();
		return totalProcessed;
	}

	// Рекурсивный метод для обработки батчей
	private async processBatch(
		offset: number,
		batchSize: number,
		locations: AvitoLocationsEntity[],
		fileName: string,
		csvHeader: string | null,
		totalProcessed: number,
		totalProducts: number,
	): Promise<void> {
		// Проверяем, не превысили ли мы общее количество продуктов
		if (offset >= totalProducts) {
			this.logger.log(`Обработка завершена. Всего обработано: ${totalProcessed} объявлений`);
			return;
		}

		// Получаем следующий батч продуктов
		const productPrices = await this.offersOutgoingRepository.getAvitoPriceProductsBatch(
			batchSize,
			offset,
		);

		// Если продукты закончились, завершаем рекурсию
		if (productPrices.length === 0) {
			this.logger.log(`Обработка завершена. Всего обработано: ${totalProcessed} объявлений`);
			return;
		}

		this.logger.log(
			`Обрабатываем батч: offset=${offset}, размер=${productPrices.length}, всего продуктов=${totalProducts}`,
		);

		// Создаем Set объекты для переиспользования
		const setBrands = new Set<string>();
		const setOems = new Set<string>();
		const photos = new Set<string>();

		let batchData: AVITO_ADS_EXT[] = [];

		// Обрабатываем текущий батч
		for (const location of locations) {
			for (const productPrice of productPrices) {
				// Очищаем Set объекты перед каждой итерацией
				setBrands.clear();
				setOems.clear();
				photos.clear();

				// Обрабатываем crossGroup
				productPrice.product?.crossGroup?.products?.map(p => {
					setBrands.add(p.brand.code);
					setOems.add(p.oem);
				});

				// Обрабатываем изображения
				this.collectImages(productPrice.product, photos);

				const descriptionBrands = Array.from(setBrands).join(', ');
				const descriptionOems = Array.from(setOems).join(', ');

				// Создаем описание
				const description = `Производитель: ${descriptionBrands}
Номера замен: ${descriptionOems}
${AvitoService.STATIC_DESCRIPTION}`;

				const date = new Date();
				date.setDate(date.getDate() + 30);

				const newAds: AVITO_ADS_EXT = {
					ets: 'all',
					AvitoId: '',
					Id: `${productPrice.product.id}_${location.id}`,
					Originality: '',
					AvitoDateEnd: date.toJSON(),
					Title: `${productPrice.product.oem} ${productPrice.product.brand.code} ${productPrice.product.name}`,
					Brand: productPrice.product.brand.code,
					Technic: 'Грузовики',
					CompanyName: '',
					ContactMethod: 'В сообщениях» или «По телефону и в сообщениях',
					GoodsType: 'Запчасти',
					Address: location.name,
					Condition: 'Новое',
					ImageUrls: Array.from(photos).join('|'),
					ListingFee: 'Package',
					Availability: 'В наличии',
					OEM: productPrice.product.oem,
					AdType: 'Товар от производителя',
					EMail: 'marketing@etsgroup.ru',
					AvitoStatus: '',
					ContactPhone: '74952152355' as string,
					Category: 'Запчасти и аксессуары',
					Price: Math.round(productPrice.price).toString(),
					Description: description,
					TypeID: '',
					SparePartType: 'Трансмиссия',
					TechnicSparePartType: 'Детали КПП',
					ProductType: 'Для грузовиков и спецтехники',
					Stock: '*',
				};

				batchData.push(newAds);
			}
		}

		// Записываем батч в файл
		await this.writeBatchToFile(batchData, fileName, csvHeader);

		// Обновляем счетчики
		totalProcessed += batchData.length;
		csvHeader = csvHeader || Object.keys(batchData[0]).join(',') + '\n';

		// Очищаем память
		batchData = [];
		batchData.length = 0;

		// Принудительная сборка мусора
		if (global.gc) {
			global.gc();
		}

		this.logger.log(
			`Обработано ${totalProcessed} объявлений (${Math.round(((offset + productPrices.length) / totalProducts) * 100)}%)`,
		);

		// Рекурсивный вызов для следующего батча
		await this.processBatch(
			offset + batchSize,
			batchSize,
			locations,
			fileName,
			csvHeader,
			totalProcessed,
			totalProducts,
		);
	}

	// Метод для сбора изображений
	private collectImages(product: any, photos: Set<string>): void {
		if (product?.images?.length > 0) {
			product.images.map(i => {
				photos.add(`https://api.etsgroup.ru/productImages${i.path}`);
			});
		}

		if (product?.crossGroup?.products?.length > 0) {
			product.crossGroup.products.map(p => {
				if (p?.images?.length > 0) {
					p.images.map(i => {
						photos.add(`https://api.etsgroup.ru/productImages${i.path}`);
					});
				}
			});
		}
	}

	// Метод для записи батча в файл
	private async writeBatchToFile(
		batchData: AVITO_ADS_EXT[],
		fileName: string,
		csvHeader: string | null,
	): Promise<void> {
		let csvContent = '';

		// Если это первый батч, добавляем заголовок
		if (!csvHeader) {
			csvContent += Object.keys(batchData[0]).join(',') + '\n';
		}

		// Добавляем данные батча
		csvContent +=
			batchData
				.map(row =>
					Object.values(row)
						.map((col: any) => `"${col ? col?.toString().replace('"', '') : ''}"`)
						.join(','),
				)
				.join('\n') + '\n';

		// Записываем в файл (appendFile всегда добавляет в конец)
		await fs.promises.appendFile(fileName, csvContent, 'utf-8');
	}

	async getToken() {
		//const AVITO_TOKEN_KEY = 'AVITO_TOKEN_KEY';

		let token = this.token;
		this.logger.debug(token);

		const getTokenAvito = async () => {
			const res = await firstValueFrom(
				this.httpService.post(
					'https://api.avito.ru/token',
					'grant_type=client_credentials&client_id=W4hZnx3FeJG4ecRIAeyB&client_secret=rRchI0k1VpMy8k7nODRNBtbjjtkaghGLVNhU52pY',
					{
						headers: {
							'Content-Type': 'application/x-www-form-urlencoded',
						},
					},
				),
			);
			this.logger.debug(res.data);
			const data = res.data;

			return data?.access_token;
		};

		const profile = token ? await this.getProfile(token as string) : undefined;

		if (profile?.result?.status === false || !token) {
			this.logger.debug('Start get token avito');
			token = await getTokenAvito();
			if (!token) {
				throw new Error('token undefined');
			}
			this.token = token;
		}
		console.log('token avito', token);
		return token;
	}

	async getProfile(token: string) {
		const res = await firstValueFrom(
			this.httpService.get('https://api.avito.ru/autoload/v1/profile', {
				headers: {
					Authorization: `Bearer ${token}`,
					'Content-Type': 'application/json',
				},
			}),
		);
		return res.data;
	}

	async avitoLastUpload() {
		const token = await this.getToken();
		const lastUploads = await this.getLastUploads(token);
		return lastUploads.reports[0];
	}

	async loadFile() {
		const token = await this.getToken();
		await firstValueFrom(
			this.httpService.post(
				'https://api.avito.ru/autoload/v1/upload',
				{},
				{
					headers: {
						Authorization: `Bearer ${token}`,
						'Content-Type': 'application/json',
					},
				},
			),
		);
	}

	//
	async getLastUploads(token: string) {
		const res = await firstValueFrom(
			this.httpService.get('https://api.avito.ru/autoload/v2/reports', {
				headers: {
					Authorization: `Bearer ${token}`,
					'Content-Type': 'application/json',
				},
			}),
		);
		return res.data;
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
		const res = await firstValueFrom(
			this.httpService.get(
				'https://api.avito.ru/autoload/v2/reports/items?query=' + itemIds100.join(','),
				{
					headers: {
						Authorization: `Bearer ${token}`,
						'Content-Type': 'application/json',
					},
				},
			),
		);
		const r = res.data;
		items = [...items, ...r.items];
		if (pages > page) {
			items = await this.getUploadItems(token, uploadId, itemIds, page + 1, items);
		}

		return items;
	}
}
