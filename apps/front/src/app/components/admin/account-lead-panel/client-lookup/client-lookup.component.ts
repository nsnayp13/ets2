import {
	ChangeDetectionStrategy,
	Component,
	forwardRef,
	inject,
	OnDestroy,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { Apollo } from 'apollo-angular';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import {
	GET_CLIENT_LOOKUP,
	GET_CLIENTS_LOOKUP,
} from '../account-lead.graphql';

const MIN_SEARCH_LENGTH = 3;

/** Фрагмент клиента из запросов lookup */
interface ClientLookupFragment {
	id: number;
	company?: { name?: string | null } | null;
	department?: { title?: string | null } | null;
	responsible?: { fullName?: string | null } | null;
}

export interface ClientLookupOption {
	label: string;
	value: number;
}

function clientToLabel(c: {
	company?: { name?: string | null } | null;
	department?: { title?: string | null } | null;
	responsible?: { fullName?: string | null } | null;
}): string {
	const parts = [
		c.company?.name ?? '',
		c.responsible?.fullName ?? '',
		c.department?.title ?? '',
	].filter(Boolean);
	return parts.join(' · ') || '—';
}

@Component({
	selector: 'ets-client-lookup',
	standalone: true,
	imports: [CommonModule, FormsModule, SelectModule],
	templateUrl: './client-lookup.component.html',
	styleUrl: './client-lookup.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => ClientLookupComponent),
			multi: true,
		},
	],
})
export class ClientLookupComponent implements ControlValueAccessor, OnDestroy {
	private readonly apollo = inject(Apollo);
	private readonly destroy$ = new Subject<void>();

	_value: number | null = null;

	clientOptions = signal<ClientLookupOption[]>([]);
	loadingById = signal(false);
	searching = signal(false);

	private filterSubject = new Subject<string>();
	private onChange: (value: number | null) => void = () => {};
	private onTouched: () => void = () => {};
	disabled = false;

	constructor() {
		this.filterSubject
			.pipe(
				debounceTime(300),
				distinctUntilChanged(),
				takeUntil(this.destroy$),
			)
			.subscribe(text => this.searchClients(text));
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	private loadClientById(id: number): void {
		this.loadingById.set(true);
		this.apollo
			.query<{ client: ClientLookupFragment | null }, { id: number }>({
				query: GET_CLIENT_LOOKUP,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: res => {
					const client = res.data?.client;
					const label = client ? clientToLabel(client) : String(id);
					this.clientOptions.set([{ label, value: id }]);
					this.loadingById.set(false);
				},
				error: () => {
					this.clientOptions.set([{ label: String(id), value: id }]);
					this.loadingById.set(false);
				},
			});
	}

	/** Поиск на бэке по названию компании (минимум 3 символа). */
	private searchClients(searchText: string): void {
		const trimmed = (searchText ?? '').trim();
		if (trimmed.length < MIN_SEARCH_LENGTH) {
			if (this._value != null) {
				this.loadClientById(this._value);
			} else {
				this.clientOptions.set([]);
			}
			this.searching.set(false);
			return;
		}

		this.searching.set(true);
		this.apollo
			.query<
				{ clients: ClientLookupFragment[] },
				{ filter: { companyName: string } }
			>({
				query: GET_CLIENTS_LOOKUP,
				variables: { filter: { companyName: trimmed } },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: res => {
					const clients = res.data?.clients ?? [];
					const options: ClientLookupOption[] = clients.map(c => ({
						label: clientToLabel(c),
						value: c.id,
					}));
					this.clientOptions.set(options);
					this.searching.set(false);
				},
				error: () => {
					this.clientOptions.set([]);
					this.searching.set(false);
				},
			});
	}

	onFilter(event: { filter: string | null }): void {
		this.filterSubject.next((event.filter ?? '').trim());
	}

	onShow(): void {
		if (this._value != null) {
			this.loadClientById(this._value);
		} else {
			this.clientOptions.set([]);
		}
	}

	onChangeValue(value: number | null): void {
		this._value = value;
		this.onChange(value);
		if (value != null) {
			this.loadClientById(value);
		} else {
			this.clientOptions.set([]);
		}
	}

	onBlur(): void {
		this.onTouched();
	}

	writeValue(value: number | null): void {
		this._value = value;
		if (value != null) {
			this.loadClientById(value);
		} else {
			this.clientOptions.set([]);
		}
	}

	registerOnChange(fn: (value: number | null) => void): void {
		this.onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled;
	}
}
