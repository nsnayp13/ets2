import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { CREATE_DXGRID, DELETE_DXGRID, GET_DXGRID, UPDATE_DXGRID } from '../dxgrid.graphql';
import { DepartmentOutput } from '@common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DxgridService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_DXGRID }).valueChanges;
	}

	getDxgrid() {
		return this.apollo
			.watchQuery<{ departments: DepartmentOutput[] }>({
				query: GET_DXGRID,
			})
			.valueChanges.pipe(
				map(result => {
					// console.log('GraphQL result service', result.data.departments);
					return result.data.departments;
				}),
			);
	}

	create(input: any) {
		return this.apollo.mutate({ mutation: CREATE_DXGRID, variables: { input } });
	}

	update(id: string, input: any) {
		return this.apollo.mutate({ mutation: UPDATE_DXGRID, variables: { id, input } });
	}

	delete(id: string) {
		return this.apollo.mutate({ mutation: DELETE_DXGRID, variables: { id } });
	}
}
