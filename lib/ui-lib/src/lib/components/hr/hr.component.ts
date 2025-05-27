import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';

@Component({
	selector: 'lib-hr',
	imports: [CommonModule, ImgComponent],
	templateUrl: './hr.component.html',
	styleUrl: './hr.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HrComponent {
  @Input() img?: string;
}
