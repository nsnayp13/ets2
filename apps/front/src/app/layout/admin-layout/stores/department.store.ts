import { Injectable, signal, inject } from '@angular/core';
import { Apollo } from 'apollo-angular';
import {
	GET_DEPARTMENTS_QUERY,
	DepartmentsResponse,
} from '@app/shared/graphql/departments/departments.query';
import { map, catchError, of } from 'rxjs';

/** Стор списка подразделений для lookup в админке (таблицы, селекты). */
@Injectable({ providedIn: 'root' })
export class AdminDepartmentStore {
	private apollo = inject(Apollo);

	readonly departments = signal<{ id: number; title: string }[]>([]);
	readonly loading = signal(false);
	readonly error = signal<unknown>(null);

	load(): void {
		if (this.departments().length > 0) return;
		this.loading.set(true);
		this.error.set(null);
		this.apollo
			.query<DepartmentsResponse>({ query: GET_DEPARTMENTS_QUERY })
			.pipe(
				map(res => (res.data?.departments ?? []).map(d => ({ id: d.id, title: d.title ?? '' }))),
				catchError(err => {
					this.error.set(err);
					return of([]);
				}),
			)
			.subscribe(list => {
				this.departments.set(list);
				this.loading.set(false);
			});
	}
}
