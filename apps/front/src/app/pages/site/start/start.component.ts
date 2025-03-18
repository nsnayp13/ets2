import {
	AfterViewInit,
	Component,
	ComponentFactoryResolver,
	Inject,
	PLATFORM_ID,
	ViewChild,
	ViewContainerRef,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { LocalStorageService } from '@app/core/services/local-storage.service';
import { UntilDestroy } from '@ngneat/until-destroy';
import { Router } from '@angular/router';
import { ImgComponent } from '@ui/components/img/img.component';
import { CarouselModule } from 'ngx-owl-carousel-o';
import { animate, style, transition, trigger } from '@angular/animations';

@UntilDestroy()
@Component({
	selector: 'app-start',
	imports: [CommonModule, ImgComponent, CarouselModule],
	templateUrl: './start.component.html',
	styleUrl: './start.component.css',
  animations: [
    trigger('slideAnimation', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('500ms ease-out', style({ opacity: 1}))
      ]),
      transition(':leave', [
        animate('500ms ease-in', style({ opacity: 0 }))
      ])
    ])
  ]
})
export class StartComponent implements AfterViewInit {
	@ViewChild('table', { read: ViewContainerRef }) table!: ViewContainerRef;
	isBrowser: boolean | undefined;
	public loading = false;

	constructor(
		private componentFactoryResolver: ComponentFactoryResolver,
		@Inject(PLATFORM_ID) platformId: any,
		private readonly localStorageService: LocalStorageService,
		private readonly router: Router,
	) {
		this.isBrowser = isPlatformBrowser(platformId);

		this.loading = true;
	}

	ngAfterViewInit() {
		if (this.isBrowser) {
			this.loadTableUserExt();
		}
	}

	async loadTableUserExt() {
		// const dynamicImportUserExt = await import('../../admin/user-ext/user-ext.component.ts');
		const dynamicImportUserExt = await import('../../admin/user-ext/user-ext.component');

		const userExtComponent = this.componentFactoryResolver.resolveComponentFactory(
			dynamicImportUserExt.UserExtComponent,
		);

		this.table?.clear();
		const userExtComponentRef = this.table?.createComponent(userExtComponent);
	}

	items = ['Слайд 1', 'Слайд 2', 'Слайд 3', 'Слайд 4'];

  customOptions = {
    items: 1,
    loop: true,
    margin: 10,
    nav: false,
    dots: false,
    autoWidth: true,
    autoHeight: true, // Автоматическая высота
    autoplay: true,  // Автопрокрутка
    autoplayTimeout: 3000, // Задержка 3 секунды
    smartSpeed: 1000, // Плавный переход
    animateOut: 'fadeOut',  // Анимация исчезновения
    animateIn: 'fadeIn',    // Анимация появления
  };

  currentIndex = 0;

  nextSlide() {
    this.currentIndex = (this.currentIndex + 1) % this.items.length;
  }

  prevSlide() {
    this.currentIndex = (this.currentIndex - 1 + this.items.length) % this.items.length;
  }

}
