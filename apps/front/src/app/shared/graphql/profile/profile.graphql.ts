import { Apollo } from 'apollo-angular';
import { inject, Injectable } from '@angular/core';
import { ACCOUNT_DETAIL, GET_PROFILE } from './profile.query';
import { AccountDetail, ProfileModel } from '@common/back-gql/graphql';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ProfileGraphqlService {
	private apollo = inject(Apollo);

	getProfile() {
		return this.apollo.watchQuery<{ profile: ProfileModel }>({ query: GET_PROFILE })
			.valueChanges;
	}

	getAccountDetailByUserId(userId: string | number): Observable<AccountDetail | null> {
		return this.apollo
			.watchQuery<{ accountDetail: AccountDetail }>({
				query: ACCOUNT_DETAIL,
				variables: { id: Number(userId) },
			})
			.valueChanges.pipe(
				map(result => result.data.accountDetail),
				catchError(() => of(null)),
			);
	}
}
