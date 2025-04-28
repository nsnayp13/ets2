import { Injectable } from '@angular/core';
import { DxgridService } from './dxgrid.service';

@Injectable()
export class DxgridUseCase {
	constructor(private service: DxgridService) {}

	load() {
		return this.service.getAll();
	}

	execute() {
		return this.service.getDxgrid();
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
