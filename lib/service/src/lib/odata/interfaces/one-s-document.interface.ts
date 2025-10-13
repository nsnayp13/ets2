import { OneSDocumentType } from '@ets/types';

/**
 * Событие изменения документа из 1С
 */
export interface OneSDocumentEventInterface extends OneSDocumentType {
	/**
	 * Временная метка события
	 */
	timestamp: Date;
}
