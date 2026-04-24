#!/usr/bin/env node
/**
 * Логирует в JSONL все сообщения группы/супергруппы в порядке прихода апдейтов
 * (практически хронология чата). Если пользователь нажал «Ответить», в записи
 * есть reply_to (id сообщения, автор, текст/вложения цитируемого).
 *
 * Запуск:
 *   TELEGRAM_BOT_TOKEN="ваш_токен" node scripts/telegram-group-replies-logger.js
 *
 * Только ответы (старое поведение): TELEGRAM_ONLY_REPLIES=1
 *
 * Важно (Telegram):
 * 1) Бот должен быть в группе.
 * 2) Чтобы бот видел ВСЕ сообщения: @BotFather → Bot Settings → Group Privacy → Turn off.
 *
 * Лог по умолчанию: telegram-group-replies-log.jsonl рядом со скриптом
 * Переопределить: TELEGRAM_LOG_FILE=/path/to/file.jsonl
 *
 * Очередь и «за сегодня»:
 * Bot API не даёт выгрузить произвольную историю чата. Доступны только
 * необработанные getUpdates (обычно до ~24 ч). При старте скрипт сначала
 * «сдувает» всю очередь (timeout=0), по умолчанию в файл пишет только
 * сообщения за календарный сегодня (таймзона TELEGRAM_TZ, по умолчанию
 * Europe/Moscow), затем в обычном режиме пишет все новые сообщения.
 * TELEGRAM_BACKFILL_TODAY_ONLY=0 — при старте писать в лог все сообщения
 * из очереди, не только за сегодня.
 *
 * TELEGRAM_OFFSET_FILE — файл с последним offset (рядом со скриптом по умолчанию).
 * TELEGRAM_OFFSET_START — если задан, подставляется вместо файла (например 0).
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const LOG_FILE =
  process.env.TELEGRAM_LOG_FILE ||
  path.join(__dirname, 'telegram-group-replies-log.jsonl');

const POLL_TIMEOUT_SEC = Math.min(50, Number(process.env.TELEGRAM_POLL_TIMEOUT || 45) || 45);
const ONLY_REPLIES = /^(1|true|yes)$/i.test(
  String(process.env.TELEGRAM_ONLY_REPLIES || '').trim(),
);

const OFFSET_FILE =
  process.env.TELEGRAM_OFFSET_FILE ||
  path.join(__dirname, 'telegram-group-bot-offset.txt');

/** При первом проходе (сдувание очереди) не писать в лог сообщения не за «сегодня» */
const BACKFILL_TODAY_ONLY = !/^(0|false|no)$/i.test(
  String(process.env.TELEGRAM_BACKFILL_TODAY_ONLY ?? '1').trim(),
);

const LOG_TZ = String(process.env.TELEGRAM_TZ || 'Europe/Moscow').trim() || 'Europe/Moscow';

let inBootstrapDrain = true;

if (!TOKEN) {
  console.error(
    'Задайте TELEGRAM_BOT_TOKEN (токен не храните в репозитории).\n' +
      'Пример: TELEGRAM_BOT_TOKEN="..." node scripts/telegram-group-replies-logger.js',
  );
  process.exit(1);
}

function readSavedOffset() {
  try {
    const t = fs.readFileSync(OFFSET_FILE, 'utf8').trim();
    const n = parseInt(t, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveOffset(current) {
  try {
    fs.writeFileSync(OFFSET_FILE, String(current), 'utf8');
  } catch (e) {
    const err = /** @type {Error} */ (e);
    // eslint-disable-next-line no-console
    console.error('Не удалось сохранить offset:', err.message || err);
  }
}

/** @param {number | undefined} unixSec */
function isUnixCalendarToday(unixSec, tz) {
  if (unixSec == null || !Number.isFinite(unixSec)) return false;
  const opts = { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' };
  const fmt = new Intl.DateTimeFormat('en-CA', opts);
  return fmt.format(new Date(unixSec * 1000)) === fmt.format(new Date());
}

const envStart = process.env.TELEGRAM_OFFSET_START;
let offset;
if (envStart !== undefined && String(envStart).trim() !== '') {
  const n = parseInt(String(envStart).trim(), 10);
  offset = Number.isFinite(n) && n >= 0 ? n : 0;
} else {
  offset = readSavedOffset();
}

/** @param {Record<string, string | number | undefined>} params */
function buildQuery(params) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) u.set(k, String(v));
  }
  return u.toString();
}

/**
 * @param {string} method
 * @param {Record<string, string | number | undefined>} params
 */
function telegram(method, params = {}) {
  const qs = buildQuery(params);
  const urlPath = `/bot${TOKEN}/${method}${qs ? `?${qs}` : ''}`;

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: 'api.telegram.org',
        path: urlPath,
        method: 'GET',
        headers: { 'User-Agent': 'ets-telegram-group-replies-logger/1' },
      },
      (res) => {
        let body = '';
        res.on('data', (c) => {
          body += c;
        });
        res.on('end', () => {
          try {
            const json = JSON.parse(body);
            if (!json.ok) {
              reject(new Error(json.description || body || 'Telegram API error'));
              return;
            }
            resolve(json.result);
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

/** @param {import('telegram').TelegramUser | undefined} u */
function userBrief(u) {
  if (!u) return null;
  const name = [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || null;
  return {
    id: u.id,
    username: u.username || null,
    is_bot: !!u.is_bot,
    first_name: u.first_name || null,
    last_name: u.last_name || null,
    display_name: name,
    language_code: u.language_code || null,
  };
}

/**
 * @param {import('telegram').Message} msg
 */
function describeAttachments(msg) {
  /** @type {Array<{ type: string; summary: string; file_id?: string; file_name?: string; mime_type?: string; file_size?: number }>} */
  const out = [];

  if (msg.photo && msg.photo.length) {
    const p = msg.photo[msg.photo.length - 1];
    out.push({
      type: 'photo',
      summary: `photo ${p.width}x${p.height}`,
      file_id: p.file_id,
      file_size: p.file_size,
    });
  }
  if (msg.document) {
    out.push({
      type: 'document',
      summary: msg.document.file_name || 'document',
      file_id: msg.document.file_id,
      file_name: msg.document.file_name,
      mime_type: msg.document.mime_type,
      file_size: msg.document.file_size,
    });
  }
  if (msg.video) {
    out.push({
      type: 'video',
      summary: `video ${msg.video.width}x${msg.video.height}`,
      file_id: msg.video.file_id,
      file_name: msg.video.file_name,
      mime_type: msg.video.mime_type,
      file_size: msg.video.file_size,
    });
  }
  if (msg.animation) {
    out.push({
      type: 'animation',
      summary: msg.animation.file_name || 'gif/mp4',
      file_id: msg.animation.file_id,
      file_name: msg.animation.file_name,
      mime_type: msg.animation.mime_type,
    });
  }
  if (msg.audio) {
    out.push({
      type: 'audio',
      summary: msg.audio.title || msg.audio.file_name || 'audio',
      file_id: msg.audio.file_id,
      file_name: msg.audio.file_name,
      mime_type: msg.audio.mime_type,
    });
  }
  if (msg.voice) {
    out.push({
      type: 'voice',
      summary: `voice ${msg.voice.duration}s`,
      file_id: msg.voice.file_id,
      mime_type: msg.voice.mime_type,
    });
  }
  if (msg.video_note) {
    out.push({
      type: 'video_note',
      summary: `video_note ${msg.video_note.length}s`,
      file_id: msg.video_note.file_id,
    });
  }
  if (msg.sticker) {
    out.push({
      type: 'sticker',
      summary: msg.sticker.emoji ? `sticker ${msg.sticker.emoji}` : 'sticker',
      file_id: msg.sticker.file_id,
    });
  }
  if (msg.poll) {
    out.push({ type: 'poll', summary: msg.poll.question });
  }
  if (msg.location) {
    out.push({
      type: 'location',
      summary: `${msg.location.latitude},${msg.location.longitude}`,
    });
  }
  if (msg.contact) {
    out.push({
      type: 'contact',
      summary: msg.contact.phone_number,
    });
  }
  if (msg.entities && msg.entities.length && !msg.text) {
    out.push({ type: 'entities_only', summary: `${msg.entities.length} entities` });
  }

  return out;
}

/**
 * Короткий текст «кому отвечают» для LLM.
 * @param {import('telegram').Message} replyTo
 */
function replyTargetSnippet(replyTo) {
  const author = userBrief(replyTo.from);
  const un = author && author.username ? `@${author.username}` : '';
  const dn = author && author.display_name ? author.display_name : '';
  const label = [un, dn].filter(Boolean).join(' ').trim() || (author ? String(author.id) : 'unknown');
  const preview = (replyTo.text || replyTo.caption || '').replace(/\s+/g, ' ').trim().slice(0, 280);
  return { author_label: label, message_id: replyTo.message_id, text_preview: preview || null };
}

/**
 * @param {import('telegram').Message} m
 * @param {'message'|'edited_message'} kind
 */
function buildRecord(m, kind) {
  const rt = m.reply_to_message;
  const isReply = !!rt;

  const chatTitle =
    m.chat && 'title' in m.chat ? /** @type {string} */ (m.chat.title) : null;
  const chatUsername =
    m.chat && 'username' in m.chat ? /** @type {string} */ (m.chat.username) : null;

  const from = userBrief(m.from);
  const replyToFrom = rt ? userBrief(rt.from) : null;
  const replySnippet = rt ? replyTargetSnippet(rt) : null;

  const attachments = describeAttachments(m);
  const replyAttachments = rt ? describeAttachments(rt) : [];

  const text = m.text || null;
  const caption = m.caption || null;

  const record = {
    schema: 'telegram.group.message.v1',
    captured_at_utc: new Date().toISOString(),
    update_kind: kind,
    is_reply: isReply,
    chat: {
      id: m.chat.id,
      type: m.chat.type,
      title: chatTitle,
      username: chatUsername,
      message_thread_id: m.message_thread_id ?? null,
    },
    message_id: m.message_id,
    date_utc: m.date ? new Date(m.date * 1000).toISOString() : null,
    from,
    /** Заполнено только если это ответ (reply) в Telegram */
    reply_to_message_id: rt ? rt.message_id : null,
    reply_to_author: replyToFrom,
    reply_to: rt
      ? {
          message_id: rt.message_id,
          date_utc: rt.date ? new Date(rt.date * 1000).toISOString() : null,
          snippet: replySnippet,
          text: rt.text || null,
          caption: rt.caption || null,
          attachments: replyAttachments,
        }
      : null,
    text,
    caption,
    attachments,
    has_attachments: attachments.length > 0,
    llm_summary_ru: buildLlmSummaryRu({
      chatTitle,
      from,
      replyToFrom,
      date: m.date,
      text,
      caption,
      attachments,
      replySnippet,
    }),
  };

  return record;
}

/**
 * @param {{
 *   chatTitle: string | null;
 *   from: ReturnType<typeof userBrief>;
 *   replyToFrom: ReturnType<typeof userBrief> | null;
 *   date?: number;
 *   text: string | null;
 *   caption: string | null;
 *   attachments: ReturnType<typeof describeAttachments>;
 *   replySnippet: ReturnType<typeof replyTargetSnippet> | null;
 * }} p
 */
function buildLlmSummaryRu(p) {
  const when = p.date ? new Date(p.date * 1000).toISOString() : '';
  const who = formatUserRu(p.from);
  const grp = p.chatTitle ? `Группа: «${p.chatTitle}». ` : '';
  const body = (p.text || p.caption || '').replace(/\s+/g, ' ').trim();
  const att =
    p.attachments.length > 0
      ? ` Вложения: ${p.attachments.map((a) => a.type).join(', ')}.`
      : '';

  if (p.replySnippet && p.replyToFrom) {
    const whom = formatUserRu(p.replyToFrom);
    const ref = ` (ответ на сообщение #${p.replySnippet.message_id})`;
    const ctx = p.replySnippet.text_preview
      ? ` Цитируется: «${p.replySnippet.text_preview}».`
      : '';
    return `${grp}[${when}] ${who} → ${whom}${ref}:${ctx} Текст: «${body || '(без текста)'}».${att}`;
  }

  return `${grp}[${when}] ${who}: «${body || '(без текста)'}».${att}`;
}

/** @param {ReturnType<typeof userBrief>} u */
function formatUserRu(u) {
  if (!u) return '(неизвестно)';
  const parts = [];
  if (u.username) parts.push(`@${u.username}`);
  if (u.display_name) parts.push(u.display_name);
  if (!parts.length) parts.push(`id:${u.id}`);
  return parts.join(' ');
}

/**
 * @param {import('telegram').Update} u
 */
function extractMessagesFromUpdate(u) {
  /** @type {Array<{ kind: 'message'|'edited_message'; msg: import('telegram').Message }>} */
  const out = [];
  if (u.message) out.push({ kind: 'message', msg: u.message });
  if (u.edited_message) out.push({ kind: 'edited_message', msg: u.edited_message });
  return out;
}

function appendLine(obj) {
  fs.appendFileSync(LOG_FILE, JSON.stringify(obj) + '\n', { encoding: 'utf8' });
}

/**
 * @param {any[]} updates
 */
function handleUpdatesBatch(updates) {
  for (const upd of updates) {
    offset = upd.update_id + 1;

    const pairs = extractMessagesFromUpdate(upd);
    for (const { kind, msg } of pairs) {
      if (msg.chat.type !== 'group' && msg.chat.type !== 'supergroup') continue;
      if (ONLY_REPLIES && !msg.reply_to_message) continue;

      if (
        inBootstrapDrain &&
        BACKFILL_TODAY_ONLY &&
        !isUnixCalendarToday(msg.date, LOG_TZ)
      ) {
        continue;
      }

      const row = buildRecord(msg, kind);
      appendLine(row);
      // eslint-disable-next-line no-console
      console.log(`+ ${row.llm_summary_ru.slice(0, 200)}${row.llm_summary_ru.length > 200 ? '…' : ''}`);
    }
  }
  saveOffset(offset);
}

async function drainPendingQueue() {
  let total = 0;
  // eslint-disable-next-line no-console
  console.log(
    `Старт: сдувание очереди getUpdates (короткий polling). ` +
      `Календарный «сегодня»: ${LOG_TZ}, в лог при старте только оно: ${
        BACKFILL_TODAY_ONLY ? 'да' : 'нет'
      }.`,
  );

  for (;;) {
    /** @type {any[]} */
    const updates = /** @type {any} */ (
      await telegram('getUpdates', {
        offset: offset || undefined,
        limit: 100,
        timeout: 0,
        allowed_updates: JSON.stringify(['message', 'edited_message']),
      })
    );
    if (!updates.length) break;
    handleUpdatesBatch(updates);
    total += updates.length;
    if (updates.length < 100) break;
  }

  // eslint-disable-next-line no-console
  console.log(`Очередь пуста. Обработано апдейтов: ${total}. Дальше — long polling (все новые сообщения).`);
}

async function loop() {
  const mode = ONLY_REPLIES ? 'только reply' : 'все сообщения';
  // eslint-disable-next-line no-console
  console.log(`Лог: ${LOG_FILE} (${mode}, группы/супергруппы). Offset: ${OFFSET_FILE}. Ctrl+C — выход.`);

  inBootstrapDrain = true;
  await drainPendingQueue();
  inBootstrapDrain = false;

  while (true) {
    try {
      /** @type {any[]} */
      const updates = /** @type {any} */ (
        await telegram('getUpdates', {
          offset: offset || undefined,
          timeout: POLL_TIMEOUT_SEC,
          allowed_updates: JSON.stringify(['message', 'edited_message']),
        })
      );
      handleUpdatesBatch(updates);
    } catch (e) {
      const err = /** @type {Error} */ (e);
      // eslint-disable-next-line no-console
      console.error(new Date().toISOString(), err.message || err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

loop();
