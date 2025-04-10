import { Injectable } from '@angular/core';
import { ContactrxService } from '../services/contactrx.service';

@Injectable({ providedIn: 'root' })
export class LoadContactrxUseCase {
	constructor(private service: ContactrxService) {}

	execute() {
		return this.service.getData();
	}
}
