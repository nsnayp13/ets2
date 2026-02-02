import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';

interface RatingItem {
	id: number;
	date: Date;
	score: number;
	author: string;
	responsible: string;
}

@Component({
	selector: 'ets-client-rating',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule, TableModule, ButtonModule, SelectModule],
	templateUrl: './client-rating.component.html',
	styleUrl: './client-rating.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientRatingComponent {
	// В будущем сюда можно прокинуть clientId и подтягивать оценки с сервера
	// @Input() componentProps?: { id?: number };

	private readonly fb = new FormBuilder();

	readonly criteria = [
		{
			key: 'card',
			label: 'Актуальность карточки и комментария',
			scoreControl: 'cardScore',
			commentControl: 'cardComment',
		},
		{
			key: 'dialog',
			label: 'Эффективность диалога',
			scoreControl: 'dialogScore',
			commentControl: 'dialogComment',
		},
		{
			key: 'needs',
			label: 'Выявление потребности',
			scoreControl: 'needsScore',
			commentControl: 'needsComment',
		},
		{
			key: 'ratio',
			label: 'Соотношение пробой / покупка',
			scoreControl: 'ratioScore',
			commentControl: 'ratioComment',
		},
		{
			key: 'impression',
			label: 'Общие впечатления',
			scoreControl: 'impressionScore',
			commentControl: 'impressionComment',
		},
	] as const;

	private nextId = 1;

	private readonly _ratings = signal<RatingItem[]>([
		{
			id: this.nextId++,
			date: new Date(),
			score: 4,
			author: 'Смирнова В.',
			responsible: 'Великанов Геннадий',
		},
	]);

	readonly ratings = computed(() => this._ratings());

	readonly scoreOptions = [
		{ label: '1', value: 1 },
		{ label: '2', value: 2 },
		{ label: '3', value: 3 },
		{ label: '4', value: 4 },
		{ label: '5', value: 5 },
	];

	historyFormVisible = signal<boolean>(false);

	readonly historyForm: FormGroup = this.fb.group(
		this.criteria.reduce(
			(acc, c) => {
				acc[c.scoreControl] = [null, Validators.required];
				acc[c.commentControl] = ['', Validators.required];
				return acc;
			},
			{} as Record<string, unknown>,
		),
	);

	hasError(controlName: string): boolean {
		const control = this.historyForm.get(controlName);
		return !!control && control.invalid && (control.touched || control.dirty);
	}

	toggleAddHistoryForm(): void {
		this.historyFormVisible.update(v => !v);
		if (!this.historyFormVisible()) {
			this.historyForm.reset();
		}
	}

	cancelHistoryForm(): void {
		this.historyFormVisible.set(false);
		this.historyForm.reset();
	}

	saveHistoryRecord(): void {
		if (this.historyForm.invalid) {
			this.historyForm.markAllAsTouched();
			return;
		}

		const raw = this.historyForm.value as Record<string, unknown>;

		const scores: number[] = [];
		const parts: string[] = [];

		for (const c of this.criteria) {
			const score = Number(raw[c.scoreControl] ?? 0);
			const comment = (raw[c.commentControl] as string) ?? '';
			if (Number.isFinite(score) && score > 0) {
				scores.push(score);
			}
			parts.push(`${c.label}: ${score || '-'} — ${comment || ''}`);
		}

		const avgScore =
			scores.length > 0
				? Math.round((scores.reduce((sum, v) => sum + v, 0) / scores.length) * 10) / 10
				: 0;

		const newItem: RatingItem = {
			id: this.nextId++,
			date: new Date(),
			score: avgScore,
			author: 'Текущий пользователь',
			responsible: 'Ответственный за клиента',
		};

		// Добавляем новую запись в начало списка
		this._ratings.update(items => [newItem, ...items]);

		this.historyForm.reset();
		this.historyFormVisible.set(false);
	}
}
