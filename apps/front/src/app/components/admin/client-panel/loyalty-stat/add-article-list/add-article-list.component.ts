import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';

interface ArticleOption {
	name: string;
	code: string;
}

interface ParameterOption {
	name: string;
	value: string;
}

@Component({
	selector: 'ets-add-article-list',
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		CardModule,
		SelectModule,
		InputTextModule,
	],
	templateUrl: './add-article-list.component.html',
	styleUrl: './add-article-list.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddArticleListComponent {
	@Input() articlesArray!: FormArray;
	@Input() articleOptions: ArticleOption[] = [];
	@Input() parameterOptions: ParameterOption[] = [];

	@Output() addArticle = new EventEmitter<void>();
	@Output() removeArticle = new EventEmitter<number>();

	getArticleControls(): FormGroup[] {
		return this.articlesArray.controls as FormGroup[];
	}

	trackByFn(index: number): number {
		return index;
	}

	onAddArticle(): void {
		this.addArticle.emit();
	}

	onRemoveArticle(index: number): void {
		this.removeArticle.emit(index);
	}
}
