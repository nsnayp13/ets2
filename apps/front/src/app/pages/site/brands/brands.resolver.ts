import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { Observable } from 'rxjs';
import { BrandsService } from '@app/pages/site/brands/brands.service';

@Injectable({ providedIn: 'root' })
export class BrandsResolver implements Resolve<any> {
  constructor(private brandService: BrandsService) {}

  resolve(): Observable<any> {
    return this.brandService.getBrands();
  }
}
