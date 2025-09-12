import { Injectable, Inject } from '@angular/core';
import { ReplaySubject, Observable } from 'rxjs';
import { DOCUMENT } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class LazyLoadingScriptService {
	private _loadedLibraries: { [url: string]: ReplaySubject<string> } = {};

	constructor(@Inject(DOCUMENT) private readonly document: Document) {}

	loadScript(url: string): Observable<string> {
		if (this._loadedLibraries[url]) {
			return this._loadedLibraries[url].asObservable();
		}

		this._loadedLibraries[url] = new ReplaySubject<string>();

		const script = this.document.createElement('script');
		script.type = 'text/javascript';
		script.src = url;
		script.onload = () => {
			this._loadedLibraries[url].next('connect script');
			this._loadedLibraries[url].complete();
		};

		this.document.body.appendChild(script);

		return this._loadedLibraries[url].asObservable();
	}

	loadCSS(href: string): Observable<string> {
		if (this._loadedLibraries[href]) {
			return this._loadedLibraries[href].asObservable();
		}

		this._loadedLibraries[href] = new ReplaySubject<string>();

		const style = this.document.createElement('link');
		style.type = 'text/css';
		style.href = href;
		style.rel = 'stylesheet';
		style.onload = () => {
			this._loadedLibraries[href].next('connect style');
			this._loadedLibraries[href].complete();
		};

		this.document.body.appendChild(style);

		return this._loadedLibraries[href].asObservable();
	}
}
