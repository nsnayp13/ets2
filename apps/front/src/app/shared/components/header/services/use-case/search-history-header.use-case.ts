import { Injectable } from '@angular/core';
import { SearchHeaderService } from '../search-header.service';

@Injectable({ providedIn: 'root' })
export class SearchHistoryHeaderUseCase {
	constructor(private service: SearchHeaderService) {}

	public execute() {
		return this.service.getHistoryProductSearch();
	}
}
