import { Injectable } from '@angular/core';
import { ContactsComp2Service } from './contacts-comp2.service';

@Injectable()
export class ContactsComp2UseCase {
	constructor(private service: ContactsComp2Service) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getContactsComp2();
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
