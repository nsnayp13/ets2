import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AppIcons } from '@app/core/icons';

@Component({
	selector: 'lib-icon',
	templateUrl: './icon.component.html',
	styleUrls: ['./icon.component.scss'],
	standalone: true,
})
export class IconComponent implements OnInit, OnChanges {
	@Input() public name: string = '';
	@Input() public width: string | undefined;
	@Input() public height: string | undefined;

	protected svg: SafeHtml | undefined;
	@Input() full: boolean | undefined;

  public dimensions: any = this;

  public constructor(private readonly sanitizer: DomSanitizer) {}

	public ngOnChanges() {
		this.setIcon();
	}

	public ngOnInit(): void {
		this.setIcon();
	}

	private setIcon() {
		if ((AppIcons as any)[this.name]) {
			let svgString = (AppIcons as any)[this.name];

      if (this.height) {
        svgString = svgString.replace(/height="\d+/, `height="${this.height}`);
      }

      if (this.width) {
        svgString = svgString.replace(/width="\d+/, `width="${this.width}`);
      }

      if(this.full) {
          svgString = svgString.replace(/height="\d+/, `height="100%`);
          svgString = svgString.replace(/width="\d+/, `width="100%`);
      }

			this.svg = this.sanitizer.bypassSecurityTrustHtml(svgString);
		}
	}
}
