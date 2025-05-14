import { Injectable } from '@angular/core';
import { ContactsCompService } from './contacts-comp.service';

@Injectable()
export class ContactsCompUseCase {
	constructor(private service: ContactsCompService) {}

	load() {
		// return this.service.getAll();
		console.log('getContactsComp', this.service.getAll());
		return this.service.getAll();
	}

	execute() {
		console.log('use case execute getContactsComp', this.service.getContactsComp());
		this.service.getContactsComp()
		return this.service.getContactsComp();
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
