import { Component, Input, OnInit, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormBuilder,
	FormControl,
	FormGroup,
	ReactiveFormsModule,
} from '@angular/forms';
import { Md5 } from 'ts-md5';
import { environment } from '../../../../../environments/environment';

export type ApiDocExampleVar = { key: string; value: string };

/**
 * Блок «пример вызова» как в старом app-example: форма параметров, pre с fetch(), кнопка «Попробовать».
 */
@Component({
	selector: 'ets-api-doc-example',
	standalone: true,
	imports: [CommonModule, ReactiveFormsModule],
	template: `
		<form [formGroup]="form" (ngSubmit)="$event.preventDefault()">
			@if (vars().length > 0) {
				<div class="row">
					<div class="col-fields">
						@for (item of vars(); track item.key) {
							<div class="field-row">
								<span class="field-label">{{ item.key }}</span>
								<input
									class="form-control"
									[formControlName]="item.key"
									type="text"
									[attr.placeholder]="item.key"
								/>
							</div>
						}
					</div>
				</div>
			}

			<pre class="fetch-pre">fetch('{{ fullUrl() }}',{{ printedBody() }})</pre>

			<button type="button" class="try-btn" (click)="tryRequest()">Попробовать</button>
			<br />
			<pre class="answer-pre">{{ answerText() }}</pre>
		</form>
	`,
	styles: `
		.row {
			display: flex;
			flex-wrap: wrap;
		}
		.col-fields {
			padding: 8px 0;
		}
		.field-row {
			margin-bottom: 8px;
		}
		.field-label {
			font-size: 12px;
			padding: 0 4px;
			color: #999;
			display: block;
		}
		.form-control {
			display: block;
			width: 100%;
			max-width: 320px;
			padding: 6px 10px;
			border: 1px solid #ccc;
			border-radius: 2px;
			font-size: 14px;
		}
		.fetch-pre,
		.answer-pre {
			background: #f5f5f5;
			border: 1px solid #ddd;
			padding: 12px;
			overflow-x: auto;
			font-size: 13px;
			line-height: 1.4;
		}
		.try-btn {
			margin-top: 8px;
			padding: 8px 16px;
			border-radius: 4px;
			border: 1px solid #999;
			background: #f0f0f0;
			cursor: pointer;
		}
		.try-btn:hover {
			background: #e5e5e5;
		}
	`,
})
export class ApiDocExampleComponent implements OnInit {
	private readonly fb = inject(FormBuilder);

	readonly url = input.required<string>();
	readonly apiVersion = input('1.3');
	readonly vars = input<ApiDocExampleVar[]>([]);

	/** Используем @Input() вместо input() сигналов — надёжная синхронизация с ngModel родителя */
	@Input() accessToken = '';
	@Input() secretKey = '';

	form!: FormGroup;
	readonly answerText = signal('Ответ сервера');

	ngOnInit(): void {
		const group: Record<string, FormControl<string | null>> = {};
		for (const item of this.vars()) {
			group[item.key] = new FormControl(item.value, { nonNullable: true });
		}
		this.form = this.fb.group(group);
	}

	fullUrl(): string {
		return `${environment.apiUrl}/ext-api/${this.url()}`;
	}

	private getParams(): Record<string, string> | null {
		const v = this.vars();
		if (!v.length) {
			return null;
		}
		const data: Record<string, string> = {};
		for (const item of v) {
			data[item.key] = this.form.get(item.key)?.value ?? '';
		}
		return data;
	}

	private getBody() {
		const params = this.getParams();
		const accessToken = this.accessToken;
		const secretKey = this.secretKey;
		const signature = Md5.hashStr(
			JSON.stringify(params) + accessToken + secretKey,
		);
		return {
			accessToken,
			api_version: this.apiVersion(),
			params,
			signature,
		};
	}

	printedBody(): string {
		return JSON.stringify(
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: this.getBody(),
			},
			null,
			2,
		);
	}

	tryRequest(): void {
		const body = this.getBody();
		fetch(this.fullUrl(), {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		})
			.then(async res => {
				const text = await res.text();
				try {
					return JSON.stringify(JSON.parse(text), null, 2);
				} catch {
					return text || String(res.status);
				}
			})
			.then(text => {
				this.answerText.set(text);
			})
			.catch(err => {
				this.answerText.set(
					`Ошибка запроса (часто из‑за CORS при вызове из браузера). Скопируйте пример fetch и выполните с сервера.\n${String(err)}`,
				);
			});
	}
}
