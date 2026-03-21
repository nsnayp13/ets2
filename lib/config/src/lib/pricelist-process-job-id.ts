/**
 * Единый jobId для задачи PROCESS_PRICELIST_FILE.
 * Позволяет искать задачу через Job.fromId и вызывать job.retry().
 */
export const PRICELIST_PROCESS_JOB_ID = (uploadId: number): string =>
	`pricelist-process-${uploadId}`;
