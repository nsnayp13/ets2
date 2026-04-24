/**
 * Значение `folder` в POST `/api/files/upload` для чата и черновиков возврата на сайте.
 * На NAS файлы пишутся в {@link REFUND_NESTED_UPLOADS_PATH_PREFIX} (см. `FileService` в apps/back).
 */
export const REFUND_SITE_FILE_UPLOAD_FOLDER = 'refund_site_files' as const;

/**
 * Устаревший токен `folder`; бэкенд всё ещё принимает его и кладёт файлы в {@link REFUND_NESTED_UPLOADS_PATH_PREFIX}.
 * @deprecated используйте {@link REFUND_SITE_FILE_UPLOAD_FOLDER}
 */
export const LEGACY_REFUND_SITE_FILE_UPLOAD_FOLDER = 'refund-attachments' as const;

/** Единый относительный префикс на NAS и в `public.file.filepath` для возвратов (сайт + multipart). */
export const REFUND_NESTED_UPLOADS_PATH_PREFIX = 'uploads/refund/attachments' as const;

/** Старый плоский каталог в `filepath` до миграции (`scripts/migrate-refund-attachments-folder-to-nested.js`). */
export const LEGACY_REFUND_UPLOADS_PATH_PREFIX = `uploads/${LEGACY_REFUND_SITE_FILE_UPLOAD_FOLDER}` as const;
