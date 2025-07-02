import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { EntityManager } from '@mikro-orm/postgresql';
import { MovementEntity } from './movement.entity';
import { WarehouseEntity } from './warehouse.entity';

type Odata<T> = {
	value: T;
};

type ProductMove = {
	Ref_Key: string;
	Date: string;
	СкладКомпании: string;
	СкладПолучатель: string;
	ДокументОснование: string;
	ДокументОснование_Type: string;
	ДатаСоздания: string;
	Товары: {
		Ref_Key: string;
		Номенклатура_Key: string;
		Количество: number;
		Цена: number;
		ЗаказПокупателя: string;
	}[];
};

@Injectable()
export class AlfaAvtoService {
	private readonly login = 'admin';
	private readonly password = '123';
	private readonly host = 'http://10.0.20.157/alfaavto_prodservis/odata/standard.odata/';

	constructor(
		private readonly http: HttpService,
		private readonly em: EntityManager,
	) {}

	async getLastProductMoves(): Promise<ProductMove[]> {
		const productMoves = await this.get<ProductMove[]>(
			`Document_ПеремещениеТоваров?$top=100&$format=json&$orderby=Date desc&$filter=Товары/ЗаказПокупателя_Type eq 'StandardODATA.Undefined'&$select=Ref_Key,Date,СкладКомпании,ДатаСоздания,ДокументОснование,СкладПолучатель`,
		);
		return productMoves;
	}

	async get<T>(path: string): Promise<T> {
		const authHeader =
			'Basic ' + Buffer.from(`${this.login}:${this.password}`).toString('base64');

		const res = await lastValueFrom(
			this.http.get<Odata<T>>(`${this.host}/${path}`, {
				headers: {
					Authorization: authHeader,
				},
			}),
		);
		return res?.data.value;
	}

	async syncMovementsFrom1C() {
		// Получаем все существующие Ref_Key из нашей БД
		const existingMovements = await this.em.find(MovementEntity, {}, { fields: ['refKey'] });
		const existingRefKeys = new Set(existingMovements.map(m => m.refKey));

		// Получаем документы перемещений из 1С
		const movements1C = await this.getMovementsFrom1C();

		for (const movement1C of movements1C) {
			// Находим склад-получатель
			const warehouseTo = await this.em.findOne(WarehouseEntity, {
				idref1c: movement1C.СкладПолучатель,
			});

			if (!warehouseTo) {
				console.warn(`Warehouse not found for idref1c: ${movement1C.СкладПолучатель}`);
				continue;
			}

			let movement: MovementEntity;

			if (existingRefKeys.has(movement1C.Ref_Key)) {
				// Если документ существует, обновляем его
				movement = await this.em.findOne(MovementEntity, { refKey: movement1C.Ref_Key });
				if (!movement) continue;
			} else {
				// Создаем новое перемещение
				movement = new MovementEntity();
				movement.refKey = movement1C.Ref_Key;
			}

			// Обновляем общие поля
			movement.departmentFrom = warehouseTo.department;
			movement.departmentTo = warehouseTo.department;
			movement.dateCreate = new Date(movement1C.Date);

			// Устанавливаем closed в true если это документ перемещения товаров
			movement.closed =
				movement1C.ДокументОснование_Type === 'StandardODATA.Document_ПеремещениеТоваров';

			// Сохраняем перемещение
			await this.em.persistAndFlush(movement);
		}
	}

	private async getMovementsFrom1C() {
		// TODO: Реализовать получение данных из 1С
		// Пример структуры данных:
		return [
			{
				Ref_Key: 'uuid-1',
				Date: '2024-03-20',
				СкладПолучатель: 'uuid-warehouse-1',
				СкладКомпании: 'uuid-warehouse-2',
				ДокументОснование_Type: 'StandardODATA.Document_ПеремещениеТоваров',
			},
		];
	}
}
