import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { IContactrxEntity } from '../contactrx.model';

@Injectable({ providedIn: 'root' })
export class ContactrxService {
	getData() {
		const data: IContactrxEntity[] = [
			{ id: '1', title: 'One' },
			{ id: '2', title: 'Two' },
		];
		return of(data).pipe(delay(500)); // эмуляция запроса
	}
}
