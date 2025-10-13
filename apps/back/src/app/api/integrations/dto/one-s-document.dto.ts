import { OneSDocumentType, OneSDocumentsType } from '@ets/types';

/**
 * DTO для документа из 1С
 */
export type OneSDocumentDto = OneSDocumentType;

/**
 * DTO для массива документов из 1С (событие 'ka')
 */
export type OneSDocumentsDto = OneSDocumentsType;
