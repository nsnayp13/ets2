import { Injectable } from '@angular/core';
import { ContactsSigService } from './contacts-sig.service';

@Injectable()
export class ContactsSigUseCase {
	constructor(private service: ContactsSigService) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getContactsSig();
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
