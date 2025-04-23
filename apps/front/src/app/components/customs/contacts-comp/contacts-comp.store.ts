import { Injectable } from '@angular/core';
import { ComponentStore } from '@ngrx/component-store';
import { tapResponse } from '@ngrx/operators';
import { ContactsCompUseCase } from './services/contacts-comp.use-case';

import { switchMap, tap } from 'rxjs';

export interface ContactsCompState {
	items: any[];
	loading: boolean;
}

@Injectable()
export class ContactsCompStore extends ComponentStore<ContactsCompState> {
	constructor(private useCase: ContactsCompUseCase) {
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
							this.patchState({ items: res.data.ContactsComp, loading: false }),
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
