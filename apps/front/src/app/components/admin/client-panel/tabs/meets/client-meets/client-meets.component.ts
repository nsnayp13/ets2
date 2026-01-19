import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { GET_MEETINGS, GetMeetingsResponse, GetMeetingsVariables } from '../meets-form.graphql';
import { MeetingOutput } from '@common/back-gql/graphql';
import { CreateFormClientMeetsComponent } from './client-meets-create-form/create-form-client-meets.component';
import { CreateFormViewMeetsComponent } from './client-meets-view-form/create-form-view-meets.component';

@Component({
	selector: 'ets-client-meets',
	standalone: true,
	imports: [
		CommonModule,
		ButtonModule,
		CreateFormClientMeetsComponent,
		CreateFormViewMeetsComponent,
	],
	templateUrl: './client-meets.component.html',
	styleUrl: './client-meets.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientMeetsComponent implements OnInit, OnChanges {
	private readonly apollo = inject(Apollo);
	private readonly cdr = inject(ChangeDetectorRef);

	@Input() componentProps?: { id?: number };

	meetings: MeetingOutput[] = [];
	isLoading = false;
	viewMode: 'list' | 'view' | 'create' = 'list';
	selectedMeetingId: string | null = null;

	get clientId(): number | undefined {
		return this.componentProps?.id;
	}

	ngOnInit(): void {
		if (this.clientId) {
			this.loadMeetings(this.clientId);
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['componentProps'] && this.clientId) {
			this.loadMeetings(this.clientId);
		}
	}

	private loadMeetings(clientId: number): void {
		if (!clientId) return;

		this.isLoading = true;
		this.cdr.markForCheck();

		this.apollo
			.query<GetMeetingsResponse, GetMeetingsVariables>({
				query: GET_MEETINGS,
				variables: {
					filter: {
						clientIds: [clientId],
					},
				},
				fetchPolicy: 'network-only',
			})
			.pipe(map(result => result.data.meetings ?? []))
			.subscribe({
				next: meetings => {
					// Сортируем по дате создания (новые сверху)
					this.meetings = [...meetings].sort((a, b) => {
						const aDate = a.dateCreate ? new Date(a.dateCreate).getTime() : 0;
						const bDate = b.dateCreate ? new Date(b.dateCreate).getTime() : 0;
						return bDate - aDate;
					});
					this.isLoading = false;
					this.cdr.markForCheck();
				},
				error: () => {
					this.meetings = [];
					this.isLoading = false;
					this.cdr.markForCheck();
				},
			});
	}

	openCreate(): void {
		this.viewMode = 'create';
		this.selectedMeetingId = null;
	}

	openView(meetingId: string): void {
		this.selectedMeetingId = meetingId;
		this.viewMode = 'view';
	}

	backToList(): void {
		this.viewMode = 'list';
		this.selectedMeetingId = null;
		if (this.clientId) {
			this.loadMeetings(this.clientId);
		}
	}

	getMeetingTitle(meeting: MeetingOutput): string {
		if (meeting.text1 && meeting.text1.trim().length > 0) {
			return meeting.text1.trim();
		}
		if (meeting.date) {
			return `Встреча от ${this.formatDate(meeting.date)}`;
		}
		return `Встреча #${meeting.id}`;
	}

	formatDate(dateStr: string | null | undefined): string {
		if (!dateStr) return '';
		const d = new Date(dateStr);
		if (Number.isNaN(d.getTime())) return dateStr;
		return d.toLocaleDateString('ru-RU', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
		});
	}
}
