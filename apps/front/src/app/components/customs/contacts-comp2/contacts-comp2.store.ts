import { Injectable } from '@angular/core';
import { ComponentStore } from '@ngrx/component-store';
import { tapResponse } from '@ngrx/operators';
import { ContactsComp2UseCase } from './services/contacts-comp2.use-case';

import { switchMap, tap } from 'rxjs';

export interface ContactsComp2State {
	items: any[];
	loading: boolean;
}

@Injectable()
export class ContactsComp2Store extends ComponentStore<ContactsComp2State> {
	constructor(private useCase: ContactsComp2UseCase) {
		super({ items: [], loading: false });
	}

	readonly items$ = this.select(state => state.items);
	readonly loading$ = this.select(state => state.loading);

	readonly load = this.effect<void>(trigger$ =>
		trigger$.pipe(
			tap(() => this.patchState({ loading: true })),
			switchMap(() =>
				this.useCase.load().pipe(
					tapResponse(
						(res: any) =>
							this.patchState({ items: res.data.ContactsComp2, loading: false }),
						() => this.patchState({ loading: false }),
					),
				),
			),
		),
	);

	readonly add = this.effect<any>(input$ =>
		input$.pipe(switchMap(input => this.useCase.create(input).pipe(tap(() => this.load())))),
	);

	readonly update = this.effect<{ id: string; input: any }>(input$ =>
		input$.pipe(
			switchMap(({ id, input }) =>
				this.useCase.update(id, input).pipe(tap(() => this.load())),
			),
		),
	);

	readonly remove = this.effect<string>(id$ =>
		id$.pipe(switchMap(id => this.useCase.delete(id).pipe(tap(() => this.load())))),
	);
}
