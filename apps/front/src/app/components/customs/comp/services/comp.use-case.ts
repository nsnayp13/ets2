import { Injectable } from '@angular/core';
import { CompService } from './comp.service';

@Injectable()
export class CompUseCase {
	constructor(private service: CompService) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getComp();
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
