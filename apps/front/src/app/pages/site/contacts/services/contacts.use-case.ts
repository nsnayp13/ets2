import { Injectable } from '@angular/core';
import { ContactsService } from '../services/contacts.service';

@Injectable({ providedIn: 'root' })
export class LoadContactsUseCase {
	constructor(private service: ContactsService) {}

	execute() {
		// return this.service.getData();
		return this.service.getPartners();
	}
}
