import { Injectable } from '@angular/core';
import { SearchHeaderService } from '../search-header.service';

@Injectable({ providedIn: 'root' })
export class AccountSearchUseCase {
	constructor(private service: SearchHeaderService) {}

	public execute(value: string) {
		return this.service.getAccountSearch(value);
	}
}
