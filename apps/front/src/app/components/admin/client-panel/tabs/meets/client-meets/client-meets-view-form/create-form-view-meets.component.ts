import {
	ChangeDetectionStrategy,
	Component,
	Input,
	OnChanges,
	OnInit,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { Textarea } from 'primeng/textarea';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { PhotoUploadComponent } from '@ets/shared';
import { TruncatePipe } from '../../../../../../../shared/pipes/truncate.pipe';
import { ClientMeetsFormComponent } from '../client-meets-form.component';

@Component({
	selector: 'ets-create-form-view-meets',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		SelectModule,
		DatePicker,
		InputTextModule,
		InputNumberModule,
		ButtonModule,
		Textarea,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
		PhotoUploadComponent,
		TruncatePipe,
	],
	templateUrl: './create-form-view-meets.component.html',
	styleUrl: './create-form-view-meets.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateFormViewMeetsComponent
	extends ClientMeetsFormComponent
	implements OnInit, OnChanges
{
	@Input() clientId!: number;
	@Input() override meetingId!: string;

	override ngOnInit(): void {
		if (this.clientId) {
			this.componentProps = { id: this.clientId };
		}
		super.ngOnInit();
	}

	override ngOnChanges(changes: SimpleChanges): void {
		if (changes['clientId'] && this.clientId) {
			this.componentProps = { id: this.clientId };
		}
		// meetingId обрабатывается базовым классом через @Input() meetingId
		super.ngOnChanges(changes);
	}
}
