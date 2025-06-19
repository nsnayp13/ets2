import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable } from 'rxjs';
import { BrandsService, Brand } from './brands.service';

@Injectable({ providedIn: 'root' })
export class BrandsResolver implements Resolve<Brand[]> {
	constructor(private brandService: BrandsService) {}

	resolve(): Observable<Brand[]> {
		return this.brandService.getBrands();
	}
}
