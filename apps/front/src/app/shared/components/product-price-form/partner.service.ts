import { Injectable, Inject } from '@angular/core';
import { ApolloClient } from '@apollo/client/core';
import { map, from } from 'rxjs';

import { PartnerOption } from './product-price-form.interface';
import { gql } from 'apollo-angular';

export const GET_PARTNERS_HASURA = gql`
	query Partners {
		partner_partner {
			id
			title
		}
	}
`;

interface PartnerPartner {
	id: number;
	title: string;
}

interface PartnersResponse {
	partner_partner: PartnerPartner[];
}

@Injectable({ providedIn: 'root' })
export class PartnersService {
	constructor(@Inject('HASURA_APOLLO_CLIENT') private hasuraApollo: ApolloClient) {}

	/**
	 * Получает список партнеров из Hasura GraphQL
	 */
	getPartners() {
		return from(
			this.hasuraApollo.query<PartnersResponse>({
				query: GET_PARTNERS_HASURA,
				fetchPolicy: 'cache-first',
			}),
		).pipe(
			map(result => {
				const partners = result.data?.partner_partner || [];
				return partners.map((partner: PartnerPartner) => ({
					value: partner.id.toString(),
					label: partner.title,
				})) as PartnerOption[];
			}),
		);
	}
}
