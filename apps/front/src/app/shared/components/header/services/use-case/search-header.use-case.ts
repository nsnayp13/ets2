import { Injectable } from '@angular/core';
import { SearchHeaderService } from '../search-header.service';

@Injectable({ providedIn: 'root' })
export class SearchHeaderUseCase {
	constructor(private service: SearchHeaderService) {}

	public execute(value?: string, type = 0) {
		return this.service.getProductSearch(value, type);
	}
}
