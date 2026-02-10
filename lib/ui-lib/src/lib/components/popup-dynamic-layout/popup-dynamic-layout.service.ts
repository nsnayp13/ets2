import {
	ComponentRef,
	Injectable,
	Type,
	ViewContainerRef,
	ChangeDetectorRef,
} from '@angular/core';
import { PopupDynamicComponent } from '../popup-dynamic/popup-dynamic.component';

export interface PopupProps {
	popupComponent: ComponentRef<PopupDynamicComponent>;
	order: number;
}

type DxPopupProps = {
	resizeEnabled?: boolean;
	shading?: boolean;
	hideOnOutsideClick?: boolean;
	width?: number | string;
	height?: number | string;
	title?: string;
};

@Injectable({
	providedIn: 'root',
})
export class PopupDynamicLayoutService {
	popups: PopupProps[] = [];
	private popupVcr!: ViewContainerRef;

	setPopupVcr(vcr: ViewContainerRef): void {
		this.popupVcr = vcr;
	}

	addPopup<C>(
		className: Type<C>,
		dxPopupProps?: DxPopupProps,
		componentProps?: any,
		callback?: () => void,
	) {
		this.createPopup<C>(this.popupVcr, className, dxPopupProps, componentProps, callback);
	}

	private removePopup(orderIndex: number) {
		const foundIndex = this.popups.findIndex(popup => popup.order === orderIndex);
		this.popupVcr.remove(foundIndex);
		this.popups[foundIndex].popupComponent.destroy();
		this.popups.splice(foundIndex, 1);
	}

	private createPopup<C>(
		vcr: ViewContainerRef,
		className: Type<C>,
		dxPopupProps?: DxPopupProps,
		componentProps?: any,
		callback?: () => void,
	): ComponentRef<PopupDynamicComponent> {
		if (!dxPopupProps) dxPopupProps!.title = 'Окно редактирования';

		const order = this.popups.length;
		const popupRef = this.createComponent<PopupDynamicComponent>(
			vcr,
			PopupDynamicComponent,
			order,
		);

		popupRef.instance.viewInitialized.subscribe(() => {
			// Ждем, пока dxPopupInstance будет установлен
			const checkAndSetup = () => {
				if (!popupRef.instance.dxPopupInstance) {
					// Если еще не установлен, повторяем попытку через небольшой интервал
					setTimeout(checkAndSetup, 50);
					return;
				}

				// Теперь dxPopupInstance доступен, настраиваем popup
				popupRef.instance.dxPopupInstance.option('onHidden', () => {
					if (callback) {
						callback();
					}
					this.removePopup(order);
				});

				if (dxPopupProps) {
					popupRef.instance.dxPopupInstance.option(dxPopupProps);
				}
				popupRef.instance.dxPopupInstance.show();

				const componentRef = this.createComponent<C>(
					popupRef.instance.popupContent,
					className,
					0,
				);
				if (componentProps) {
					// eslint-disable-next-line @typescript-eslint/ban-ts-comment
					// @ts-expect-error
					componentRef.instance['componentProps'] = componentProps;
					// Если в componentProps есть isEditMode, устанавливаем его отдельно
					if (componentProps.isEditMode !== undefined) {
						// eslint-disable-next-line @typescript-eslint/ban-ts-comment
						// @ts-expect-error
						componentRef.instance['isEditMode'] = componentProps.isEditMode;
					}
				}
				// Прокидываем callback в дочерний компонент, если у него есть такой input
				if (callback) {
					// Устанавливаем callback с небольшой задержкой, чтобы компонент успел инициализироваться
					setTimeout(() => {
						const instance = componentRef.instance;
						if (instance) {
							// eslint-disable-next-line @typescript-eslint/ban-ts-comment
							// @ts-expect-error
							instance['callback'] = callback;
							// Принудительно запускаем change detection
							componentRef.injector.get(ChangeDetectorRef).markForCheck();
						}
					}, 0);
				}
			};

			// Начинаем проверку с небольшой задержкой
			setTimeout(checkAndSetup, 100);
		});

		const popup: PopupProps = {
			popupComponent: popupRef,
			order: order,
		};
		this.popups.push(popup);

		return popupRef;
	}

	private createComponent<T>(
		vcr: ViewContainerRef,
		className: Type<T>,
		order = 0,
	): ComponentRef<T> {
		const component = vcr.createComponent(className, { index: order });
		return component;
	}
}
