import {
	ChangeDetectionStrategy,
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	Input,
	OnInit,
	TemplateRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'lib-swiper',
	imports: [CommonModule],
	templateUrl: './swiper.component.html',
	styleUrl: './swiper.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class SwiperComponent implements OnInit {
  @Input() items: any[] = [];
  @Input() itemTemplate!: TemplateRef<any>;
  @Input() customOptions: any = {
    slidesPerView: 4,    // ← camelCase формат
    spaceBetween: 30,
    navigation: true
  };

  ngOnInit() {
    console.log('customOptions', this.customOptions);
  }

  trackById(index: number, item: any): string {
    return item._id || index.toString();
  }
}
