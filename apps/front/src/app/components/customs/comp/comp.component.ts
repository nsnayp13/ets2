// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CompFacade } from './services/comp.facade';
import { CompUseCase } from './services/comp.use-case';
import { CompStore } from './comp.store';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-comp',
	imports: [CommonModule],
	providers: [CompStore, CompFacade, CompUseCase],
	templateUrl: './comp.component.html',
	styleUrls: ['./comp.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class CompComponent {
	readonly facade = inject(CompFacade);
	readonly items$ = this.facade.items$;
	readonly Comp$ = this.facade.getComp$(); //graphql

	ngOnInit() {
		this.facade.load();

		this.Comp.subscribe(Comp => {
			console.log('Comp$ component', Comp);
		});
	}
}
