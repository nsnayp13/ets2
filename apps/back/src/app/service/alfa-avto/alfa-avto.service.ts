import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

type Odata<T> = {
	value: T;
};

type ProductMove = {
	Ref_Key: string;
	Date: string;
	СкладКомпании: string;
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

	constructor(private readonly http: HttpService) {}

	async getLastProductMoves() {
		const productMoves = await this.get<ProductMove[]>(
			`Document_ПеремещениеТоваров?$top=100&$format=json&$orderby=Date desc&$filter=Товары/ЗаказПокупателя_Type eq 'StandardODATA.Undefined'&$select=Ref_Key,Date,СкладКомпании,ДатаСоздания,ДокументОснование`,
		);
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
}
