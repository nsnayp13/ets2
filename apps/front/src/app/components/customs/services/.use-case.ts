import { Injectable } from '@angular/core';
import { Service } from './.service';

@Injectable()
export class UseCase {
	constructor(private service: Service) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.get();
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
