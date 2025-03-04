import { Component, Input } from '@angular/core';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { NgIf } from '@angular/common';

@Component({
	selector: 'lib-link',
	templateUrl: './link.component.html',
	styleUrls: ['./link.component.scss'],
	standalone: true,
	imports: [ButtonComponent, CaptionComponent, NgIf],
})
export class LinkComponent {
	@Input() public href: string | undefined;
}
