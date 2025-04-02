import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import 'zone.js';
import {DevExtremeComponent} from "./dev-extreme/dev-extreme.component";

createApplication()
    .then((app) => {
        const DevExtreme = createCustomElement(DevExtremeComponent, { injector: app.injector });
        customElements.define('dev-extreme', DevExtreme);
    })
    .catch((err) => console.error(err));
