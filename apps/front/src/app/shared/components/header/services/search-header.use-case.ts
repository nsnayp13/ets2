import { Injectable } from '@angular/core';
import { SearchHeaderService } from './search-header.service';

@Injectable({ providedIn: 'root' })
export class SearchHeaderUseCase {
	constructor(private service: SearchHeaderService) {}

	load() {
		return this.service.getAll();
	}

	execute(value: string) {
		return this.service.getProductSearch(value);
	}
}
