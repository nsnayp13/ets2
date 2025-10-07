import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { GET_DXGRID, CREATE_DXGRID, UPDATE_DXGRID, DELETE_DXGRID } from '../dxgrid.graphql';
import { PartnerOutput } from '../../../../../../../../apps/common/back-gql/graphql';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class DxgridService {
	constructor(private apollo: Apollo) {}

	getAll() {
		return this.apollo.watchQuery({ query: GET_DXGRID }).valueChanges;
	}

	getDxgrid() {
		return this.apollo
			.watchQuery<{ partners: PartnerOutput[] }>({
				query: GET_DXGRID,
			})
			.valueChanges.pipe(
				map(result => {
					console.log('GraphQL result service', result.data.partners);
					return result.data.partners;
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
