import { EventEmitter, InjectionToken } from '@angular/core';

export interface ControlInterface {}

export interface ControlViewInterface {
	clickedToEdit: EventEmitter<boolean>;
}

export const CONTROL_TEMPLATE = new InjectionToken<ControlInterface | ControlViewInterface>(
	'control_template',
);
