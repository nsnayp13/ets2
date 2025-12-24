import { Injectable, inject } from '@angular/core';
import { map, from } from 'rxjs';

import { PartnerOption } from './product-price-form.interface';
import { Apollo } from 'apollo-angular';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '../../../shared/graphql/departments/departments.query';

@Injectable({ providedIn: 'root' })
export class PartnersService {
	private apollo = inject(Apollo);

	/**
	 * Получает список партнеров (подразделений) из бекенда GraphQL
	 */
	getPartners() {
		return from(
			this.apollo.query<DepartmentsResponse>({
				query: GET_DEPARTMENTS_QUERY,
				fetchPolicy: 'cache-first',
			}),
		).pipe(
			map(result => {
				const departments = result.data?.departments || [];
				return departments
					.map(department => ({
						value: department.id.toString(),
						label: department.title || '',
					}))
					.sort((a, b) => a.label.localeCompare(b.label, 'ru')) as PartnerOption[];
			}),
		);
	}
}
