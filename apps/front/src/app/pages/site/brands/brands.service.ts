import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

export interface Brand {
	name: string;
	src: string;
	link: string;
	alt: string;
}

@Injectable({ providedIn: 'root' })
export class BrandsService {
	private brands: Brand[] = [
		{
			name: 'Euroricambi',
			link: 'https://etsgroup.ru/articles/er',
			src: 'https://old.etsgroup.ru/assets/img/brands/er.png',
			alt: 'brand',
		},
		{
			name: 'ZF',
			link: 'https://etsgroup.ru/articles/zf',
			src: 'https://old.etsgroup.ru/assets/img/brands/zf.png',
			alt: 'brand',
		},
		{
			name: 'Sachs',
			link: 'https://etsgroup.ru/articles/sachs',
			src: 'https://old.etsgroup.ru/assets/img/brands/sachs.png',
			alt: 'brand',
		},
		{
			name: 'Tas',
			link: 'https://etsgroup.ru/articles/tas',
			src: 'https://old.etsgroup.ru/assets/img/brands/tas.png',
			alt: 'brand',
		},
		{
			name: 'Dph',
			link: 'https://etsgroup.ru/articles/dph',
			src: 'https://old.etsgroup.ru/assets/img/brands/dph.png',
			alt: 'brand',
		},
		{
			name: 'Diesel Technic',
			link: 'https://etsgroup.ru/articles/dt',
			src: 'https://old.etsgroup.ru/assets/img/brands/dt.png',
			alt: 'brand',
		},
		{
			name: 'INA',
			link: 'https://etsgroup.ru/articles/ina',
			src: 'https://old.etsgroup.ru/assets/img/brands/ina.png',
			alt: 'brand',
		},
		{
			name: 'NISSENS',
			link: 'https://etsgroup.ru/articles/nissens',
			src: 'https://old.etsgroup.ru/assets/img/brands/nissens.png',
			alt: 'brand',
		},
		{
			name: 'TRW',
			link: 'https://etsgroup.ru/articles/trw',
			src: 'https://old.etsgroup.ru/assets/img/brands/trw.png',
			alt: 'brand',
		},
		{
			name: 'LEMA',
			link: 'https://etsgroup.ru/articles/lema',
			src: 'https://old.etsgroup.ru/assets/img/brands/lema.png',
			alt: 'brand',
		},
		{
			name: 'Kolbenschmidt',
			link: 'https://etsgroup.ru/articles/ks',
			src: 'https://old.etsgroup.ru/assets/img/brands/ks.png',
			alt: 'brand',
		},
		{
			name: 'Burkert Fahrzeugteile',
			link: 'https://etsgroup.ru/articles/bf',
			src: 'https://old.etsgroup.ru/assets/img/brands/bf.png',
			alt: 'brand',
		},
		{
			name: 'OE Germany',
			link: 'https://etsgroup.ru/articles/oeg',
			src: 'https://old.etsgroup.ru/assets/img/brands/oegermany.png',
			alt: 'brand',
		},
		{
			name: 'Mahle',
			link: 'https://etsgroup.ru/articles/mahle',
			src: 'https://old.etsgroup.ru/assets/img/brands/mahle.png',
			alt: 'brand',
		},
		{
			name: 'Sampa',
			link: 'https://etsgroup.ru/articles/sampa',
			src: 'https://old.etsgroup.ru/assets/img/brands/sampa.png',
			alt: 'brand',
		},
		{
			name: 'Victor Reinz',
			link: 'https://etsgroup.ru/articles/vr',
			src: 'https://old.etsgroup.ru/assets/img/brands/vr.jpg',
			alt: 'brand',
		},
		{
			name: 'Se-M Lastik',
			link: 'https://etsgroup.ru/articles/sem',
			src: 'https://old.etsgroup.ru/assets/img/brands/sem.png',
			alt: 'brand',
		},
		{
			name: 'Elring',
			link: 'https://etsgroup.ru/articles/elring',
			src: 'https://old.etsgroup.ru/assets/img/brands/elring.png',
			alt: 'brand',
		},
		{
			name: 'Knecht',
			link: 'https://etsgroup.ru/articles/knecht',
			src: 'https://old.etsgroup.ru/assets/img/brands/knecht.png',
			alt: 'brand',
		},
		{
			name: 'Kacmazlar',
			link: 'https://etsgroup.ru/articles/kacmazlar',
			src: 'https://old.etsgroup.ru/assets/img/brands/kacmazlar.png',
			alt: 'brand',
		},
		{
			name: 'Wirksam',
			link: 'https://etsgroup.ru/articles/wirksam',
			src: 'https://old.etsgroup.ru/assets/img/brands/wirksam_full.png',
			alt: 'brand',
		},
		{
			name: 'Lemförder',
			link: 'https://etsgroup.ru/articles/lemforder',
			src: 'https://old.etsgroup.ru/assets/img/brands/lemforder.png',
			alt: 'brand',
		},
		{
			name: 'Fersa',
			link: 'https://etsgroup.ru/articles/fersa',
			src: 'https://siteapi.etsgroup.ru/img/brands/fersa.jpg',
			alt: 'brand',
		},
		{
			name: 'Miba',
			link: 'https://etsgroup.ru/articles/miba',
			src: 'https://old.etsgroup.ru/img_serv/brands/MIBA.png',
			alt: 'brand',
		},
	];

	getBrands(): Observable<Brand[]> {
		return of(this.brands);
	}
}
