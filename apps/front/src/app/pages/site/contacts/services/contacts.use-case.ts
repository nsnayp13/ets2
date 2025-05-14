import { Injectable } from '@angular/core';
import { ContactsService } from './contacts.service';

@Injectable({ providedIn: 'root' })
export class ContactsUseCase {
	constructor(private service: ContactsService) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getContacts();
	}
}
