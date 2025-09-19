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

	addPopup<C>(className: Type<C>, dxPopupProps?: DxPopupProps, componentProps?: any) {
		this.createPopup<C>(this.popupVcr, className, dxPopupProps, componentProps);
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
	): ComponentRef<PopupDynamicComponent> {
		if (dxPopupProps) dxPopupProps.title = 'Окошечко редактирования';

		const order = this.popups.length;
		const popupRef = this.createComponent<PopupDynamicComponent>(
			vcr,
			PopupDynamicComponent,
			order,
		);

		popupRef.instance.viewInitialized.subscribe(() => {
			setTimeout(() => {
				popupRef.instance.dxPopupInstance.option('onHidden', () => {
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
				console.log(componentRef);
				if (componentProps) {
					// eslint-disable-next-line @typescript-eslint/ban-ts-comment
					// @ts-expect-error
					componentRef.instance['componentProps'] = componentProps;
				}
			}, 0);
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
