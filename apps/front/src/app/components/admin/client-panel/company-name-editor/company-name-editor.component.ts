import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	inject,
	Input,
	OnChanges,
	Output,
	signal,
	SimpleChanges,
	ViewChild,
	WritableSignal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { Apollo, gql } from 'apollo-angular';
import { CompanyOutput } from '@common/back-gql/graphql';
import { CompanyService } from '../services/company.service';
import { LoggerService } from '../../../../core/services/logger.service';

const PATCH_COMPANY = gql`
	mutation PatchCompany($input: CompanyPatchInput!) {
		patchCompany(input: $input) {
			id
			name
		}
	}
`;

@Component({
	selector: 'ets-company-name-editor',
	standalone: true,
	imports: [CommonModule, FormsModule, ButtonModule, TooltipModule],
	templateUrl: './company-name-editor.component.html',
	styleUrl: './company-name-editor.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanyNameEditorComponent implements OnChanges {
	@Input() companyId: string | number | null = null;
	@Input() name = '';
	@Input() isEditing = false;

	@Output() startEdit = new EventEmitter<void>();
	@Output() save = new EventEmitter<string>();
	@Output() cancel = new EventEmitter<void>();

	private readonly apollo = inject(Apollo);
	private readonly companyService = inject(CompanyService);
	private readonly logger = inject(LoggerService);

	editingValue = '';
	readonly isSaving: WritableSignal<boolean> = signal(false);

	@ViewChild('nameInput', { static: false }) nameInput?: { nativeElement: HTMLInputElement };

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['isEditing'] && this.isEditing) {
			this.editingValue = this.name;
			setTimeout(() => {
				this.nameInput?.nativeElement.focus();
				this.nameInput?.nativeElement.select();
			}, 0);
		}
	}

	get isNameValid(): boolean {
		return this.editingValue.trim().length >= 3;
	}

	onSave(): void {
		if (!this.isNameValid || this.isSaving()) return;
		const trimmed = this.editingValue.trim();
		if (trimmed === this.name) {
			this.save.emit(trimmed);
			return;
		}
		const id = this.companyId != null ? Number(this.companyId) : null;
		if (id == null) return;

		this.isSaving.set(true);
		this.apollo
			.mutate<{ patchCompany: CompanyOutput }>({
				mutation: PATCH_COMPANY,
				variables: {
					input: { id, name: trimmed },
				},
			})
			.subscribe({
				next: result => {
					if (result.data?.patchCompany) {
						this.companyService.refetch();
						this.save.emit(trimmed);
					}
					this.isSaving.set(false);
				},
				error: err => {
					this.logger.error('[CompanyNameEditor] Error updating company name:', err);
					this.isSaving.set(false);
				},
			});
	}

	onCancel(): void {
		this.cancel.emit();
	}
}
