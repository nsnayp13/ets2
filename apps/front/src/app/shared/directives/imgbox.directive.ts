import { Directive, ElementRef, Renderer2, HostListener, Input, booleanAttribute } from '@angular/core';

@Directive({
	selector: '[etsImgbox]',
	standalone: true,
})
export class ImgboxDirective {
	@Input({ transform: booleanAttribute }) etsImgbox!: boolean;
	@Input() appImgbox: boolean = false;
	@Input() backdropOpacity: number = 0.6; // Прозрачность затемнения
	@Input() modalSize: string = 'max-w-[96vw] max-h-[96vh]'; // Размер изображения в модальном окне

	private backdrop!: HTMLElement;
	private modalContainer!: HTMLElement;
	private modalImage!: HTMLImageElement;

	constructor(
		private el: ElementRef,
		private renderer: Renderer2,
	) {
		this.createModalElements();
	}

	private createModalElements() {
		// Затемнение
		this.backdrop = this.renderer.createElement('div');
		this.renderer.setStyle(this.backdrop, 'position', 'fixed');
		this.renderer.setStyle(this.backdrop, 'top', '0');
		this.renderer.setStyle(this.backdrop, 'left', '0');
		this.renderer.setStyle(this.backdrop, 'width', '100vw');
		this.renderer.setStyle(this.backdrop, 'height', '100vh');
		this.renderer.setStyle(
			this.backdrop,
			'backgroundColor',
			`rgba(0, 0, 0, ${this.backdropOpacity})`,
		);
		this.renderer.setStyle(this.backdrop, 'zIndex', '50');
		this.renderer.setStyle(this.backdrop, 'display', 'flex');
		this.renderer.setStyle(this.backdrop, 'alignItems', 'center');
		this.renderer.setStyle(this.backdrop, 'justifyContent', 'center');
		this.renderer.setStyle(this.backdrop, 'opacity', '0');
		this.renderer.setStyle(this.backdrop, 'transition', 'opacity 0.3s ease-in-out');

		// Контейнер модального окна
		this.modalContainer = this.renderer.createElement('div');
		this.renderer.setStyle(this.modalContainer, 'position', 'relative');

		// Картинка в модальном окне
		this.modalImage = this.renderer.createElement('img');
		this.renderer.setStyle(this.modalImage, 'borderRadius', '8px');
		this.renderer.setStyle(this.modalImage, 'boxShadow', '0px 5px 15px rgba(0, 0, 0, 0.3)');
		this.renderer.setStyle(this.modalImage, 'transition', 'transform 0.3s ease-in-out');

		// Кнопка закрытия
		const closeButton = this.renderer.createElement('button');
		this.renderer.setProperty(closeButton, 'innerHTML', '✖');
		this.renderer.setStyle(closeButton, 'position', 'absolute');
		this.renderer.setStyle(closeButton, 'top', '0px');
		this.renderer.setStyle(closeButton, 'right', '10px');
		this.renderer.setStyle(closeButton, 'background', 'transparent');
		this.renderer.setStyle(closeButton, 'border', 'none');
		this.renderer.setStyle(closeButton, 'fontSize', '24px');
		this.renderer.setStyle(closeButton, 'color', '#fff');
		this.renderer.setStyle(closeButton, 'cursor', 'pointer');

		// Добавление элементов в DOM
		this.renderer.appendChild(this.modalContainer, this.modalImage);
		this.renderer.appendChild(this.modalContainer, closeButton);
		this.renderer.appendChild(this.backdrop, this.modalContainer);

		// Закрытие при клике на фон
		this.renderer.listen(this.backdrop, 'click', event => {
			if (event.target === this.backdrop) this.closeModal();
		});

		// Закрытие при клике на кнопку
		this.renderer.listen(closeButton, 'click', () => this.closeModal());
	}

	@HostListener('click')
	openModal() {
		this.renderer.setStyle(this.backdrop, 'opacity', '1');
		this.renderer.setProperty(this.modalImage, 'src', this.el.nativeElement.src);
		this.renderer.setProperty(this.modalImage, 'alt', this.el.nativeElement.alt);
		this.renderer.setStyle(this.modalImage, 'maxWidth', '94vw');
		this.renderer.setStyle(this.modalImage, 'maxHeight', '94vh');
		document.body.appendChild(this.backdrop);
	}

	private closeModal() {
		this.renderer.setStyle(this.backdrop, 'opacity', '0');
		setTimeout(() => {
			if (this.backdrop.parentNode) {
				this.renderer.removeChild(document.body, this.backdrop);
			}
		}, 300);
	}
}
