import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	inject,
	Input,
	OnInit,
	Output,
	EventEmitter,
} from '@angular/core';
import { FormArray, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { ProductLookupComponent } from '../../../../../shared/components/product-lookup/product-lookup.component';
import type { ProductLookupFilter } from '../../../../../shared/components/product-lookup/product-lookup.graphql';

@Component({
	selector: 'ets-add-article-list',
	imports: [
		CommonModule,
		ReactiveFormsModule,
		ButtonModule,
		CardModule,
		InputTextModule,
		ProductLookupComponent,
	],
	templateUrl: './add-article-list.component.html',
	styleUrl: './add-article-list.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddArticleListComponent implements OnInit {
	private readonly cdr = inject(ChangeDetectorRef);

	@Input() articlesArray!: FormArray;

	/** Фильтр, передаваемый в product-lookup (например, { typeIds: [19, 20] }) */
	@Input() productBaseFilter: ProductLookupFilter = { typeIds: [19, 20] };

	@Output() addArticle = new EventEmitter<void>();
	@Output() removeArticle = new EventEmitter<number>();

	ngOnInit(): void {
		this.articlesArray.valueChanges.subscribe(() => this.cdr.markForCheck());
	}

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
