import { Injectable } from '@angular/core';
import { ContactsService } from './contacts.service';

@Injectable({ providedIn: 'root' }) // ✅ Это обязательно для DI
export class ContactsUseCase {
	constructor(private service: ContactsService) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getContacts();
	}

	create(input: any) {
		return this.service.create(input);
	}

	update(id: string, input: any) {
		return this.service.update(id, input);
	}

	delete(id: string) {
		return this.service.delete(id);
	}
}
