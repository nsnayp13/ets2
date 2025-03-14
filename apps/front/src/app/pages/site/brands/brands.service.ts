import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface Brand {
  name: string;
  image: string;
  link: string;
}

@Injectable({ providedIn: 'root' })
export class BrandsService {

  private brands: Brand[] = [
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    },
    {
      name: 'Euroricambi',
      image: 'https://old.etsgroup.ru/assets/img/brands/er.png',
      link: 'https://etsgroup.ru/articles/er',
    }
  ];

  getBrands(): Observable<Brand[]> {
    return of(this.brands);
  }
}
