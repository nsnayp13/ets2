# Решение: не применяются отступы у `p-tree-node-content` в PrimeNG Tree

## Проблема

В левом дереве (`client-panel -> tree-company`) не удавалось убрать вертикальные отступы у узлов:

- у `p-tree-node-content` оставались отступы сверху/снизу;
- у родительских и дочерних узлов поведение было одинаково "плотно не сжимается";
- обычные CSS-override по классу не всегда срабатывали.

## Причина

Главная причина была в теме PrimeNG:

- стили `p-tree-node-content` брали значения из CSS-переменных:
  - `padding: var(--p-tree-node-padding)`
  - `gap: var(--p-tree-node-gap)`
- отступы между уровнями брались из:
  - `padding-block-start: var(--p-tree-gap)` для `.p-tree-root-children` и `.p-tree-node-children`.

Из-за этого локальные правки только селекторами часто проигрывали каскад/приоритет теме.

## Принятое решение

Использован надежный способ: заданы PrimeNG CSS-переменные прямо на `p-tree` (inline style bindings), чтобы тема читала уже нужные значения:

- `[style.--p-tree-node-padding]="'0px'"`
- `[style.--p-tree-node-gap]="'0px'"`
- `[style.--p-tree-gap]="'0px'"`
- `[style.--p-tree-node-border-radius]="'4px'"`

Дополнительно в component CSS оставлены поддерживающие overrides:

- `padding-top/bottom` у `.p-tree-node-content` принудительно `0`;
- `padding-block-start` у `.p-tree-root-children` и `.p-tree-node-children` принудительно `0`;
- отступ вложенности возвращается отдельно через токен:
  - `--ets-tree-children-indent`.

Отдельно для визуального комфорта hover у клиентского узла добавлено локальное пространство текста:

- `.node-wrapper.client { padding: 2px !important; }`

Это не ломает compact-режим `p-tree-node-content`, но убирает ощущение "прилипания" текста к фону при hover.

## Что изменено

Файлы:

- `apps/front/src/app/components/admin/tree-company/tree-company.component.html`
- `apps/front/src/app/components/admin/tree-company/tree-company.component.css`
- `apps/front/src/styles/admin-form-design-tokens.css`

## Как проверить

1. Открыть страницу с деревом клиентов.
2. В DevTools выбрать `div.p-tree-node-content`.
3. Проверить computed значения:
   - `padding-top: 0`
   - `padding-bottom: 0`
   - `gap: 0`
4. Проверить вложенные списки:
   - у `.p-tree-root-children` и `.p-tree-node-children` нет `padding-block-start`.
5. Убедиться, что левый отступ вложенности есть (через токен `--ets-tree-children-indent`), но лишних вертикальных отступов нет.
6. Проверить hover по строке клиента: вокруг текста есть небольшой внутренний воздух (`2px`).

Если визуально не обновилось в dev-режиме:

- сделать жесткое обновление `Ctrl+F5`;
- при необходимости перезапустить `npx nx serve front`.
