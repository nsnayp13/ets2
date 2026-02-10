# SEO в Angular - Настройка и использование

## Обзор

Angular приложения по умолчанию являются Single Page Applications (SPA), что создает проблемы для SEO, так как поисковые роботы не могут индексировать динамический контент. Решение - **Server-Side Rendering (SSR)** через Angular Universal.

## Server-Side Rendering (SSR)

### Что такое SSR

**SSR** - рендеринг Angular приложения на сервере, что позволяет поисковым роботам видеть полностью отрендеренный HTML с контентом.

### Преимущества SSR для SEO

1. **Индексация контента** - поисковые роботы видят полный HTML
2. **Быстрая загрузка** - первый рендер происходит на сервере
3. **Мета-теги** - динамические meta теги работают корректно
4. **Open Graph** - корректное отображение в социальных сетях

### Настройка SSR в Angular

#### 1. Установка Angular SSR

```bash
ng add @angular/ssr
```

Или для Nx workspace:

```bash
nx g @angular/ssr:ng-add --project=front
```

#### 2. Структура файлов SSR

```
apps/front/
├── server.ts              # Express сервер для SSR
├── src/
│   ├── main.server.ts     # Точка входа для сервера
│   └── app/
│       ├── app.config.ts
│       └── app.config.server.ts  # Конфигурация для SSR
```

#### 3. Конфигурация server.ts

```typescript
import { AngularNodeAppEngine, createNodeRequestHandler } from '@angular/ssr/node';
import express from 'express';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const app = express();

// Статические файлы
app.use(
	express.static(browserDistFolder, {
		maxAge: '1y',
		index: false,
	}),
);

// SSR обработчик
const angularApp = new AngularNodeAppEngine({
	distPath: browserDistFolder,
	bootstrap: () => import('./server/main.server'),
});

app.use('/**', (req, res, next) => {
	angularApp
		.handle(req)
		.then(response => {
			if (response) {
				writeResponseToNodeResponse(response, res);
			} else {
				next();
			}
		})
		.catch(next);
});
```

#### 4. Конфигурация app.config.server.ts

```typescript
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { serverRoutes } from '../../server.routes';

const serverConfig: ApplicationConfig = {
	providers: [provideServerRendering(withRoutes(serverRoutes))],
};
```

#### 5. Запуск SSR

**Development:**

```bash
nx serve front --configuration=development
```

**Production:**

```bash
nx build front --configuration=production
node dist/apps/front/server/server.mjs
```

## Meta теги и Title

### Title Service

**Title Service** - сервис Angular для управления заголовком страницы.

#### Использование в компоненте

```typescript
import { Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, ActivatedRoute } from '@angular/router';

@Component({
	selector: 'app-product',
	template: `
		...
	`,
})
export class ProductComponent implements OnInit {
	constructor(
		private title: Title,
		private route: ActivatedRoute,
	) {}

	ngOnInit() {
		// Установка заголовка
		this.title.setTitle('Название товара - Магазин');

		// Или динамически из route data
		this.route.data.subscribe(data => {
			this.title.setTitle(`${data.product.name} - Магазин`);
		});
	}
}
```

#### Использование в резолвере

```typescript
import { ResolveFn } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { inject } from '@angular/core';

export const productResolver: ResolveFn<Product> = route => {
	const title = inject(Title);
	const productService = inject(ProductService);

	return productService.getProduct(route.params['id']).pipe(
		tap(product => {
			title.setTitle(`${product.name} - Магазин`);
		}),
	);
};
```

### Meta Service

**Meta Service** - сервис для управления meta тегами.

#### Базовое использование

```typescript
import { Component, OnInit } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

@Component({
	selector: 'app-product',
	template: `
		...
	`,
})
export class ProductComponent implements OnInit {
	constructor(
		private meta: Meta,
		private title: Title,
	) {}

	ngOnInit() {
		// Установка title
		this.title.setTitle('Название товара - Магазин');

		// Установка meta тегов
		this.meta.updateTag({ name: 'description', content: 'Описание товара' });
		this.meta.updateTag({ name: 'keywords', content: 'товар, магазин, покупка' });
		this.meta.updateTag({ property: 'og:title', content: 'Название товара' });
		this.meta.updateTag({ property: 'og:description', content: 'Описание товара' });
		this.meta.updateTag({ property: 'og:image', content: 'https://example.com/image.jpg' });
	}
}
```

#### Создание сервиса для SEO

```typescript
import { Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface SeoData {
	title?: string;
	description?: string;
	keywords?: string;
	image?: string;
	url?: string;
	type?: string;
}

@Injectable({
	providedIn: 'root',
})
export class SeoService {
	constructor(
		private meta: Meta,
		private title: Title,
	) {}

	updateSeoData(data: SeoData) {
		// Title
		if (data.title) {
			this.title.setTitle(data.title);
		}

		// Meta description
		if (data.description) {
			this.meta.updateTag({ name: 'description', content: data.description });
			this.meta.updateTag({ property: 'og:description', content: data.description });
		}

		// Keywords
		if (data.keywords) {
			this.meta.updateTag({ name: 'keywords', content: data.keywords });
		}

		// Open Graph
		if (data.title) {
			this.meta.updateTag({ property: 'og:title', content: data.title });
		}

		if (data.image) {
			this.meta.updateTag({ property: 'og:image', content: data.image });
		}

		if (data.url) {
			this.meta.updateTag({ property: 'og:url', content: data.url });
		}

		if (data.type) {
			this.meta.updateTag({ property: 'og:type', content: data.type });
		}

		// Twitter Card
		this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
		if (data.title) {
			this.meta.updateTag({ name: 'twitter:title', content: data.title });
		}
		if (data.description) {
			this.meta.updateTag({ name: 'twitter:description', content: data.description });
		}
		if (data.image) {
			this.meta.updateTag({ name: 'twitter:image', content: data.image });
		}
	}

	clearSeoData() {
		this.meta.removeTag('name="description"');
		this.meta.removeTag('name="keywords"');
		this.meta.removeTag('property="og:title"');
		this.meta.removeTag('property="og:description"');
		this.meta.removeTag('property="og:image"');
		this.meta.removeTag('property="og:url"');
	}
}
```

#### Использование SEO сервиса

```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { SeoService } from './core/services/seo.service';

@Component({
	selector: 'app-product',
	template: `
		...
	`,
})
export class ProductComponent implements OnInit, OnDestroy {
	constructor(private seoService: SeoService) {}

	ngOnInit() {
		this.seoService.updateSeoData({
			title: 'Название товара - Магазин',
			description: 'Подробное описание товара с ключевыми словами',
			keywords: 'товар, категория, бренд',
			image: 'https://example.com/product-image.jpg',
			url: 'https://example.com/products/123',
			type: 'product',
		});
	}

	ngOnDestroy() {
		this.seoService.clearSeoData();
	}
}
```

## Open Graph и Social Media

### Open Graph теги

Open Graph теги используются для корректного отображения ссылок в социальных сетях.

#### Основные теги

```typescript
// Open Graph
og:title - Заголовок
og:description - Описание
og:image - Изображение
og:url - URL страницы
og:type - Тип контента (website, article, product)
og:site_name - Название сайта
og:locale - Локаль (ru_RU, en_US)

// Twitter Card
twitter:card - Тип карточки (summary, summary_large_image)
twitter:title - Заголовок
twitter:description - Описание
twitter:image - Изображение
```

#### Пример настройки

```typescript
updateOpenGraph(data: {
  title: string;
  description: string;
  image: string;
  url: string;
  type?: string;
}) {
  const baseUrl = 'https://example.com';

  this.meta.updateTag({ property: 'og:title', content: data.title });
  this.meta.updateTag({ property: 'og:description', content: data.description });
  this.meta.updateTag({ property: 'og:image', content: data.image });
  this.meta.updateTag({ property: 'og:url', content: `${baseUrl}${data.url}` });
  this.meta.updateTag({ property: 'og:type', content: data.type || 'website' });
  this.meta.updateTag({ property: 'og:site_name', content: 'Название сайта' });
  this.meta.updateTag({ property: 'og:locale', content: 'ru_RU' });

  // Twitter
  this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
  this.meta.updateTag({ name: 'twitter:title', content: data.title });
  this.meta.updateTag({ name: 'twitter:description', content: data.description });
  this.meta.updateTag({ name: 'twitter:image', content: data.image });
}
```

## Structured Data (Schema.org)

### Что такое Structured Data

**Structured Data** - разметка данных в формате JSON-LD для поисковых систем.

### Типы разметки

#### Organization (Организация)

```typescript
addOrganizationSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Название компании',
    url: 'https://example.com',
    logo: 'https://example.com/logo.png',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+7-XXX-XXX-XX-XX',
      contactType: 'customer service'
    }
  };

  this.addSchema(schema);
}
```

#### Product (Товар)

```typescript
addProductSchema(product: Product) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images,
    brand: {
      '@type': 'Brand',
      name: product.brand
    },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'RUB',
      availability: 'https://schema.org/InStock'
    }
  };

  this.addSchema(schema);
}
```

#### BreadcrumbList (Хлебные крошки)

```typescript
addBreadcrumbSchema(breadcrumbs: Array<{name: string, url: string}>) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `https://example.com${crumb.url}`
    }))
  };

  this.addSchema(schema);
}
```

#### Article (Статья)

```typescript
addArticleSchema(article: Article) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    image: article.image,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: {
      '@type': 'Person',
      name: article.author
    },
    publisher: {
      '@type': 'Organization',
      name: 'Название сайта',
      logo: {
        '@type': 'ImageObject',
        url: 'https://example.com/logo.png'
      }
    }
  };

  this.addSchema(schema);
}
```

### Добавление Schema в компонент

```typescript
import { DOCUMENT } from '@angular/common';
import { Inject } from '@angular/core';

export class SeoService {
	constructor(@Inject(DOCUMENT) private document: Document) {}

	addSchema(schema: object) {
		const script = this.document.createElement('script');
		script.type = 'application/ld+json';
		script.text = JSON.stringify(schema);
		this.document.head.appendChild(script);
	}

	removeSchema() {
		const scripts = this.document.head.querySelectorAll('script[type="application/ld+json"]');
		scripts.forEach(script => script.remove());
	}
}
```

## Sitemap

### Создание Sitemap

Sitemap помогает поисковым роботам находить и индексировать страницы.

#### Генерация Sitemap на сервере

```typescript
// server.ts
app.get('/sitemap.xml', (req, res) => {
	const sitemap = generateSitemap();
	res.set('Content-Type', 'text/xml');
	res.send(sitemap);
});

function generateSitemap(): string {
	const baseUrl = 'https://example.com';
	const urls = [
		{ loc: `${baseUrl}/`, changefreq: 'daily', priority: '1.0' },
		{ loc: `${baseUrl}/products`, changefreq: 'daily', priority: '0.8' },
		{ loc: `${baseUrl}/about`, changefreq: 'monthly', priority: '0.5' },
	];

	// Добавить динамические URL из БД
	// const products = await getProducts();
	// products.forEach(product => {
	//   urls.push({
	//     loc: `${baseUrl}/products/${product.id}`,
	//     changefreq: 'weekly',
	//     priority: '0.7'
	//   });
	// });

	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
	.map(
		url => `  <url>
    <loc>${url.loc}</loc>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`,
	)
	.join('\n')}
</urlset>`;
}
```

#### Sitemap через Angular сервис

```typescript
// sitemap.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
	providedIn: 'root',
})
export class SitemapService {
	constructor(private http: HttpClient) {}

	generateSitemap(): Observable<string> {
		// Получить все URL из API
		return this.http
			.get<string[]>('/api/sitemap-urls')
			.pipe(map(urls => this.buildSitemapXml(urls)));
	}

	private buildSitemapXml(urls: string[]): string {
		const baseUrl = 'https://example.com';
		return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
	.map(
		url => `  <url>
    <loc>${baseUrl}${url}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>`,
	)
	.join('\n')}
</urlset>`;
	}
}
```

## Robots.txt

### Создание robots.txt

```typescript
// server.ts
app.get('/robots.txt', (req, res) => {
	const robots = `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
`;
	res.set('Content-Type', 'text/plain');
	res.send(robots);
});
```

### Динамический robots.txt

```typescript
app.get('/robots.txt', (req, res) => {
	const isProduction = process.env.NODE_ENV === 'production';

	const robots = isProduction
		? `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
`
		: `User-agent: *
Disallow: /
`;

	res.set('Content-Type', 'text/plain');
	res.send(robots);
});
```

## Оптимизация для SEO

### 1. Semantic HTML

Используйте семантические HTML теги:

```html
<header>
	<nav>
		<ul>
			<li><a routerLink="/">Главная</a></li>
		</ul>
	</nav>
</header>

<main>
	<article>
		<h1>Заголовок статьи</h1>
		<p>Содержимое статьи</p>
	</article>
</main>

<footer>
	<p>© 2024 Компания</p>
</footer>
```

### 2. Alt теги для изображений

```html
<img [src]="product.image" [alt]="product.name + ' - описание товара'" loading="lazy" />
```

### 3. Заголовки (H1-H6)

```html
<h1>Главный заголовок страницы</h1>
<h2>Подзаголовок раздела</h2>
<h3>Подзаголовок подраздела</h3>
```

**Правила:**

- Один H1 на странице
- Иерархия H1 → H2 → H3
- Не пропускать уровни

### 4. Canonical URL

```typescript
addCanonicalUrl(url: string) {
  const baseUrl = 'https://example.com';
  const canonicalUrl = `${baseUrl}${url}`;

  let link = this.document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = this.document.createElement('link');
    link.setAttribute('rel', 'canonical');
    this.document.head.appendChild(link);
  }
  link.setAttribute('href', canonicalUrl);
}
```

### 5. Ленивая загрузка изображений

```html
<img [src]="image" loading="lazy" decoding="async" />
```

### 6. Оптимизация производительности

**Lazy Loading модулей:**

```typescript
const routes: Routes = [
	{
		path: 'products',
		loadChildren: () => import('./products/products.module').then(m => m.ProductsModule),
	},
];
```

**Preloading стратегия:**

```typescript
provideRouter(routes, withPreloading(PreloadAllModules));
```

## Проверка SEO

### Инструменты

1. **Google Search Console**
    - Проверка индексации
    - Просмотр ошибок
    - Анализ производительности

2. **Google Rich Results Test**
    - Проверка Structured Data
    - Тестирование разметки

3. **Lighthouse**
    - SEO аудит
    - Производительность
    - Best practices

4. **PageSpeed Insights**
    - Анализ скорости загрузки
    - Рекомендации по оптимизации

### Проверка SSR

```bash
# Проверка отрендеренного HTML
curl http://localhost:4000/products/123

# Проверка meta тегов
curl http://localhost:4000/products/123 | grep -i "meta"
```

## Best Practices

### 1. Уникальный контент

- Каждая страница должна иметь уникальный title и description
- Избегайте дублирования контента

### 2. Оптимизация URL

```typescript
// Плохо
/products?id=123

// Хорошо
/products/123/nazvanie-tovara
```

### 3. 301 редиректы

```typescript
// app.config.ts
provideRouter(routes, {
	// Редирект со старого URL на новый
	redirectTo: '/new-url',
	pathMatch: 'full',
});
```

### 4. HTTPS

- Используйте HTTPS для всего сайта
- Настройте редирект с HTTP на HTTPS

### 5. Мобильная версия

- Responsive дизайн
- Mobile-first подход
- Тестирование на мобильных устройствах

### 6. Скорость загрузки

- Минификация кода
- Сжатие изображений
- Кэширование
- CDN для статических файлов

## Пример полной настройки

### app.component.ts

```typescript
import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { SeoService } from './core/services/seo.service';
import { filter } from 'rxjs/operators';

@Component({
	selector: 'app-root',
	template: '<router-outlet></router-outlet>',
})
export class AppComponent implements OnInit {
	constructor(
		private router: Router,
		private seoService: SeoService,
	) {}

	ngOnInit() {
		// Обновление canonical URL при навигации
		this.router.events
			.pipe(filter(event => event instanceof NavigationEnd))
			.subscribe((event: NavigationEnd) => {
				this.seoService.addCanonicalUrl(event.url);
			});
	}
}
```

### product.component.ts

```typescript
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SeoService } from './core/services/seo.service';
import { ProductService } from './services/product.service';

@Component({
	selector: 'app-product',
	template: `
		...
	`,
})
export class ProductComponent implements OnInit {
	product$ = this.route.data.pipe(map(data => data['product']));

	constructor(
		private route: ActivatedRoute,
		private seoService: SeoService,
		private productService: ProductService,
	) {}

	ngOnInit() {
		this.product$.subscribe(product => {
			if (product) {
				// SEO данные
				this.seoService.updateSeoData({
					title: `${product.name} - Магазин`,
					description: product.description,
					keywords: `${product.name}, ${product.brand}, ${product.category}`,
					image: product.image,
					url: `/products/${product.id}`,
					type: 'product',
				});

				// Structured Data
				this.seoService.addProductSchema(product);

				// Canonical URL
				this.seoService.addCanonicalUrl(`/products/${product.id}`);
			}
		});
	}
}
```

## Заключение

Настройка SEO в Angular требует:

1. **SSR** - для рендеринга на сервере
2. **Meta теги** - Title и Meta сервисы
3. **Open Graph** - для социальных сетей
4. **Structured Data** - JSON-LD разметка
5. **Sitemap** - для индексации
6. **Robots.txt** - для управления роботами
7. **Оптимизация** - производительность и контент

Помните: SEO - это долгосрочный процесс. Регулярно проверяйте индексацию, анализируйте метрики и улучшайте контент.


