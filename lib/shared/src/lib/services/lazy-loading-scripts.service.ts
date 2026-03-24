import { Injectable, Inject } from '@angular/core';
import { ReplaySubject, Observable } from 'rxjs';
import { DOCUMENT } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class LazyLoadingScriptService {
	private _loadedLibraries: { [url: string]: ReplaySubject<string> } = {};
	private static readonly scriptLoadedAttr = 'data-lazy-script-loaded';
	private static readonly styleLoadedAttr = 'data-lazy-style-loaded';

	constructor(@Inject(DOCUMENT) private readonly document: Document) {}

	loadScript(url: string): Observable<string> {
		if (this._loadedLibraries[url]) {
			return this._loadedLibraries[url].asObservable();
		}

		this._loadedLibraries[url] = new ReplaySubject<string>();
		const result$ = this._loadedLibraries[url];
		const existingScript = this.document.querySelector(`script[src="${url}"]`) as
			| HTMLScriptElement
			| null;

		if (existingScript) {
			if (existingScript.getAttribute(LazyLoadingScriptService.scriptLoadedAttr) === 'true') {
				result$.next('connect script');
				result$.complete();
			} else {
				existingScript.addEventListener('load', () => {
					existingScript.setAttribute(LazyLoadingScriptService.scriptLoadedAttr, 'true');
					result$.next('connect script');
					result$.complete();
				});
			}
			return result$.asObservable();
		}

		const script = this.document.createElement('script');
		script.type = 'text/javascript';
		script.src = url;
		script.onload = () => {
			script.setAttribute(LazyLoadingScriptService.scriptLoadedAttr, 'true');
			result$.next('connect script');
			result$.complete();
		};

		this.document.body.appendChild(script);

		return result$.asObservable();
	}

	loadCSS(href: string): Observable<string> {
		if (this._loadedLibraries[href]) {
			return this._loadedLibraries[href].asObservable();
		}

		this._loadedLibraries[href] = new ReplaySubject<string>();
		const result$ = this._loadedLibraries[href];
		const existingStyle = this.document.querySelector(`link[rel="stylesheet"][href="${href}"]`) as
			| HTMLLinkElement
			| null;

		if (existingStyle) {
			if (existingStyle.getAttribute(LazyLoadingScriptService.styleLoadedAttr) === 'true') {
				result$.next('connect style');
				result$.complete();
			} else {
				existingStyle.addEventListener('load', () => {
					existingStyle.setAttribute(LazyLoadingScriptService.styleLoadedAttr, 'true');
					result$.next('connect style');
					result$.complete();
				});
			}
			return result$.asObservable();
		}

		const style = this.document.createElement('link');
		style.type = 'text/css';
		style.href = href;
		style.rel = 'stylesheet';
		style.onload = () => {
			style.setAttribute(LazyLoadingScriptService.styleLoadedAttr, 'true');
			result$.next('connect style');
			result$.complete();
		};

		this.document.body.appendChild(style);

		return result$.asObservable();
	}
}
