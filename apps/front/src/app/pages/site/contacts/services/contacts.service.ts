import { Injectable } from '@angular/core';
import { of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { IContactsEntity } from '../contacts.model';

@Injectable({ providedIn: 'root' })
export class ContactsService {
	getData() {
		const data: IContactsEntity[] = [
			{ id: '1', title: 'One' },
			{ id: '2', title: 'Two' },
		];
		return of(data).pipe(delay(500)); // эмуляция запроса
	}
}
