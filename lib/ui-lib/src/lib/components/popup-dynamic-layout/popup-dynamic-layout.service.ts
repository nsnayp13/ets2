import { ComponentRef, Injectable, Type, ViewContainerRef } from '@angular/core';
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

	addPopup<C>(className: Type<C>, dxPopupProps?: DxPopupProps) {
		this.createPopup<C>(this.popupVcr, className, dxPopupProps);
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
	): ComponentRef<PopupDynamicComponent> {
		if (dxPopupProps) dxPopupProps.title = 'Окошечко редактирования';

		const order = this.popups.length;
		const componentRef = this.createComponent<PopupDynamicComponent>(
			vcr,
			PopupDynamicComponent,
			order,
		);

		componentRef.instance.viewInitialized.subscribe(() => {
			setTimeout(() => {
				componentRef.instance.dxPopupInstance.option('onHidden', () => {
					this.removePopup(order);
				});

				if (dxPopupProps) {
					componentRef.instance.dxPopupInstance.option(dxPopupProps);
				}
				componentRef.instance.dxPopupInstance.show();

				this.createComponent<C>(componentRef.instance.popupContent, className, 0);
			}, 0);
		});

		const popup: PopupProps = {
			popupComponent: componentRef,
			order: order,
		};
		this.popups.push(popup);

		return componentRef;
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
