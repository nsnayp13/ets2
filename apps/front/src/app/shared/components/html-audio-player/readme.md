# HtmlAudioPlayerComponent (`ets-html-audio-player`)

Универсальный аудиоплеер для воспроизведения записей звонков. Используется на странице звонков и в разделе «История» клиента. Поддерживает один клик для выбора и автозапуска трека, листание prev/next, прогресс, громкость и ссылку на запись.

---

## Параметры (Inputs)

| Input | Тип | По умолчанию | Описание |
|-------|-----|--------------|----------|
| `audioUrl` | `string \| null \| undefined` | — | URL аудиофайла. При смене значения плеер переключает трек; при `null`/пусто — сброс. |
| `autoplayWhenReady` | `boolean` | `false` | Если `true` при установке нового `audioUrl`, воспроизведение начнётся по событию `canplay` (без второго клика). Родитель должен выставить флаг **до** смены URL (или задать URL в следующем тике). |
| `callInfo` | `CallInfo \| null` | — | Данные о звонке для отображения (телефон, пользователь, дата, длительность, транскрипт и т.д.). |
| `callId` | `string \| null` | — | Идентификатор текущего звонка (для якоря и скролла к записи). |
| `callTitle` | `string` | `''` | Название звонка; в UI показывается сокращённо (до 4 символов) в кнопке-ссылке. |
| `callLinkHref` | `string \| null` | — | Полный `href` ссылки на запись (например `#call-123`), чтобы не уходить на корень при клике. |
| `scrollToCallFn` | `(event: Event, callId: string \| null) => void` | — | Колбэк при клике по ссылке на звонок (скролл к элементу в списке). |
| `navigateToPreviousFn` | `() => void` | — | Переход к предыдущему звонку (кнопка «назад»). |
| `navigateToNextFn` | `() => void` | — | Переход к следующему звонку (кнопка «вперёд»). |
| `hasPrevious` | `boolean` | `false` | Есть ли предыдущий звонок; иначе кнопка «назад» перематывает на 10 сек. |
| `hasNext` | `boolean` | `false` | Есть ли следующий звонок. |

### CallInfo

```ts
interface CallInfo {
  phoneNumber?: string;
  userName?: string;
  userPhoto?: string;
  date?: string | Date;
  duration?: number | string;
  transcribe?: string;
}
```

---

## События (Outputs)

| Output | Тип | Когда эмитится |
|--------|-----|-----------------|
| `playStarted` | `EventEmitter<HtmlAudioPlayerComponent>` | В момент запуска воспроизведения (`play()`). |
| `playStopped` | `EventEmitter<void>` | При явной остановке через `stop()` (не при паузе и не при окончании трека). |

---

## Публичные методы

| Метод | Описание |
|-------|----------|
| `getAudioElement()` | Возвращает `HTMLAudioElement \| null` для внешнего доступа к нативному audio. |
| `schedulePlayWhenReady()` | Устанавливает внутренний флаг «запустить по готовности». Вызывать **до** смены `audioUrl`, чтобы при следующем `changeTrack` воспроизведение стартовало по `canplay` (один клик). |
| `togglePlay()` | Play/пауза текущего трека. При паузе `playStopped` не эмитится. |
| `play()` | Запуск воспроизведения без смены трека (если уже играет — без эффекта). |
| `stop()` | Остановка, сброс позиции в 0 и эмит `playStopped`. |

---

## Внутреннее состояние (signals, доступно в шаблоне)

| Сигнал/поле | Тип | Назначение |
|-------------|-----|------------|
| `isPlaying()` | `boolean` | Идёт ли воспроизведение. |
| `isLoadingTrack()` | `boolean` | Идёт загрузка трека (смена URL до `canplay`/`error`); в UI — спиннер вместо play/pause. |
| `currentTime()` | `number` | Текущая позиция в секундах. |
| `duration()` | `number` | Длительность трека в секундах. |
| `volume()` | `number` | Громкость 0–1. |
| `showVolumeControl()` | `boolean` | Открыт ли попап громкости. |

---

## Логика работы

### Смена трека (`audioUrl` setter)

1. При новом непустом URL:
   - Сохраняется предыдущий URL; в signal записывается новый.
   - Если URL реально изменился: `isPlaying = false`, `isLoadingTrack = true` (сразу убирается «pause» от старого трека и показывается лоадер).
   - Вычисляется намерение воспроизведения: `shouldPlay = autoplayWhenReady || playWhenReady` (внутренний флаг от `schedulePlayWhenReady()`), затем `playWhenReady` сбрасывается.
   - Если уже есть `audio` (ViewChild):
     - При `shouldPlay` или смене URL планируется `setTimeout(0, () => changeTrack(url, shouldPlay))`, чтобы после отрисовки вызвать смену трека и при необходимости подписаться на `canplay`.
     - Иначе (только смена URL без автоплея) — ничего не планируется.
   - Если `audio` ещё нет (первое появление плеера в DOM):
     - В `pendingTrack` сохраняется `{ url, playWhenReady: shouldPlay }`; фактическая смена трека выполнится в `ngAfterViewInit`, когда ViewChild уже будет доступен.
2. При `null`/пустом URL: сброс `_audioUrl`, `pendingTrack`, обновление UI.

### changeTrack(trackUrl, playWhenReady)

- Сбрасывает прогресс и `isPlaying`, выставляет `isLoadingTrack = true`.
- Устанавливает `audio.src = trackUrl`, вызывает `audio.load()`.
- Подписывается на `canplay` и `error` (по одному разу): в колбэке вызывается `clearLoading()` (сброс `isLoadingTrack`). Если передан флаг воспроизведения и URL не сменился — вызывается `startPlayback()`.
- Если трек уже в кэше (`audio.readyState >= 3`), в `queueMicrotask` вызываются `clearLoading()` и при необходимости `startPlayback()`, чтобы не пропустить уже произошедший `canplay`.

### Первое появление в DOM

- Если при установке `audioUrl` у компонента ещё нет `audio` (ViewChild), трек не переключается в сеттере, а сохраняется в `pendingTrack`.
- В `ngAfterViewInit` при наличии `pendingTrack` вызывается `changeTrack(pending.url, pending.playWhenReady)` и `pendingTrack` очищается — так обеспечивается один клик даже когда плеер создаётся по условию `*ngIf="currentAudioUrl"`.

### Паттерн «один клик» для родителя

Чтобы один клик по строке/записи и сразу запуск воспроизведения:

1. Вызвать `schedulePlayWhenReady()` у плеера (если он уже в DOM).
2. Установить `autoplayWhenReady = true`.
3. В **следующем** тике установить `audioUrl` (например через `setTimeout(0, () => this.currentAudioUrl = url)`), чтобы к моменту вызова сеттера `audioUrl` в плеере уже был `autoplayWhenReady === true`.
4. Через ещё один `setTimeout(0)` сбросить `autoplayWhenReady = false`.

Так делают страница звонков и раздел «История» клиента.

### События audio и UI

- `loadedmetadata` — обновление `duration` и прогресс-бара.
- `timeupdate` — обновление `currentTime` и слайдера (троттлинг 200 ms).
- `ended` — сброс `isPlaying`, прогресс-бар обновляется; `playStopped` не эмитится.
- Кнопка play/pause при `isLoadingTrack()` показывает спиннер и недоступна.

### Кнопки управления

- **Назад**: при `hasPrevious` и заданном `navigateToPreviousFn` — вызов колбэка; иначе перемотка на 10 сек назад.
- **Вперёд**: при `hasNext` и заданном `navigateToNextFn` — вызов колбэка.
- Клик по ссылке с `callTitle` вызывает `scrollToCallFn(event, callId)` при наличии колбэка.

---

## Зависимости

- `CommonModule`, `FormsModule`
- PrimeNG: `TooltipModule`, `SliderModule`
- RxJS: `fromEvent`, `take`, `throttleTime`

Change detection: `OnPush`.
