import {
	AngularNodeAppEngine,
	createNodeRequestHandler,
	isMainModule,
	writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');
const uploadsFolder = resolve(process.cwd(), 'nas/uploads');

// Определяем режим разработки
const isDev = process.env['NODE_ENV'] !== 'production';
const indexHtmlPath = isDev
	? resolve(process.cwd(), 'apps/front/src/index.html')
	: resolve(browserDistFolder, 'index.html');

console.log('[Server] Mode:', isDev ? 'DEVELOPMENT' : 'PRODUCTION');
console.log('[Server] Index HTML path:', indexHtmlPath);

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * Example Express Rest API endpoints can be defined here.
 * Uncomment and define endpoints as necessary.
 *
 * Example:
 * ```ts
 * app.get('/api/**', (req, res) => {
 *   // Handle API request
 * });
 * ```
 */

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
	res.status(200).json({
		status: 'ok',
		timestamp: new Date().toISOString(),
		uptime: process.uptime(),
	});
});

/**
 * Serve uploaded files directly from nas/uploads.
 */
app.use(
	'/uploads',
	express.static(uploadsFolder, {
		maxAge: '1d',
		index: false,
		redirect: false,
		etag: true,
		lastModified: true,
	}),
);

/**
 * Serve static files from /browser
 */
app.use(
	express.static(browserDistFolder, {
		maxAge: '1y',
		index: false,
		redirect: false,
	}),
);

/**
 * Handle all requests by rendering the Angular application with SSR.
 */
app.use('/**', (req, res, next) => {
	const startTime = Date.now();
	console.log('[SSR] Start rendering:', req.url);

	angularApp
		.handle(req)
		.then(async response => {
			const renderDuration = Date.now() - startTime;
			console.log(`[SSR] Angular rendered in ${renderDuration}ms:`, req.url);

			if (response) {
				const writeStart = Date.now();
				await writeResponseToNodeResponse(response, res);
				const writeDuration = Date.now() - writeStart;
				const totalDuration = Date.now() - startTime;
				console.log(
					`[SSR] Response sent in ${writeDuration}ms (total: ${totalDuration}ms):`,
					req.url,
				);
			} else {
				next();
			}
		})
		.catch(next);
});

/**
 * Start the server if this module is the main entry point.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url)) {
	const port = process.env['PORT'] || 4000;
	app.listen(port, () => {
		console.log(`Node Express server listening on http://localhost:${port}`);
	});
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
