import type { DeferredContent } from "@odata2ts/odata-core";
export declare enum AccountType {
    Active = "Active",
    ActivePassive = "ActivePassive",
    Passive = "Passive"
}
export declare enum AccountingRecordType {
    Credit = "Credit",
    Debit = "Debit"
}
export declare enum AccumulationRecordType {
    Expense = "Expense",
    Receipt = "Receipt"
}
export declare enum AllowedSign {
    Any = "Any",
    Nonnegative = "Nonnegative"
}
export declare enum AllowedLength2 {
    Fixed = "Fixed",
    Variable = "Variable"
}
export declare enum DateFractions {
    Date = "Date",
    DateTime = "DateTime",
    Time = "Time"
}
export interface AccumulationRegister_ТоварыВПроизводстве {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ТоварыВПроизводстве_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ТоварыВПроизводстве_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface AccumulationRegister_ЗаказыПоставщикам {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ЗаказыПоставщикам_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыПоставщикам_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Заказано: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ЗаказПоставщику: Document_ЗаказПоставщику | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ОстаткиАвтомобилей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ОстаткиАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ОстаткиАвтомобилей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface AccumulationRegister_БюджетДоходовИРасходов {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетДоходовИРасходов_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетДоходовИРасходов_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    СуммаДоходУпр: string | null;
    СуммаРасходУпр: string | null;
    СуммаДоходРег: string | null;
    СуммаРасходРег: string | null;
    Recorder_Type: string;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СтатьяДоходовИРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface AccumulationRegister_КомплектацияАвтомобилей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_КомплектацияАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_КомплектацияАвтомобилей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаУпр: string | null;
    СуммаПродажи: string | null;
    СуммаПродажиУпр: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Recorder_Type: string;
    Номенклатура_Type: string | null;
    Партия_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface AccumulationRegister_ЗаказыРаспределение {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ЗаказыРаспределение_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыРаспределение_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказПокупателя: string | null;
    ЗаказПоставщика: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    ЗаказПокупателя_Type: string | null;
    ЗаказПоставщика_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ОстаткиТоваровКомпании {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ОстаткиТоваровКомпании_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ОстаткиТоваровКомпании_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    СкладКомпании_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    СуммаРозн: string | null;
    ХозОперация_Key: string | null;
    КоличествоПереоценки: string | null;
    Цена: string | null;
    Контрагент: string | null;
    СуммаСкидки: string | null;
    Recorder_Type: string;
    Контрагент_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_КассыККМ {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_КассыККМ_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_КассыККМ_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    КассаККМ_Key: string | null;
    СпособОплаты_Key: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    СпособОплаты: Catalog_ТипыОплат | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface InformationRegister_ДопроведениеПоПартиям {
    Recorder: string;
    RecordSet: Array<InformationRegister_ДопроведениеПоПартиям_RowType>;
    Recorder_Type: string;
}
export interface InformationRegister_ДопроведениеПоПартиям_RecordType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string;
    Recorder_Type: string;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface InformationRegister_ЦеныОпций {
    Recorder: string;
    RecordSet: Array<InformationRegister_ЦеныОпций_RowType>;
    Recorder_Type: string;
}
export interface InformationRegister_ЦеныОпций_RecordType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Модель_Key: string;
    ВариантКомплектации_Key: string;
    Опция_Key: string;
    Цена: string | null;
    Recorder_Type: string;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Опция: Catalog_Опции | null | DeferredContent;
}
export interface AccumulationRegister_етс_ДоступностьТоваров {
    Recorder_Key: string;
    RecordSet: Array<AccumulationRegister_етс_ДоступностьТоваров_RowType>;
}
export interface AccumulationRegister_етс_ДоступностьТоваров_RecordType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Номенклатура_Key: string | null;
    ЧасовРаботы: number | null;
    ЧасовДоступно: string | null;
    Реализовано: string | null;
    Recorder: Document_етс_РасчетДоступности | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface AccumulationRegister_БюджетПродаж {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетПродаж_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетПродаж_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Номенклатура: string | null;
    ХозОперация_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СебестоимостьУпр: string | null;
    Recorder_Type: string;
    Номенклатура_Type: string | null;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface InformationRegister_СтатутсыЗаказовССайта_AlfaAvto1C_ru {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_СтатутсыЗаказовССайта_AlfaAvto1C_ru_RowType>;
}
export interface InformationRegister_СтатутсыЗаказовССайта_AlfaAvto1C_ru_RecordType {
    Recorder_Key: string | null;
    LineNumber: string | null;
    Active: boolean | null;
    ЗаказПокупателяССайта_Key: string;
    Номенклатура_Key: string;
    ИдентификаторСтроки: string;
    Статус_Key: string | null;
    Recorder: Document_ЗаказПокупателяССайта_AlfaAvto1C_ru | null | DeferredContent;
    ЗаказПокупателяССайта: Document_ЗаказПокупателяССайта_AlfaAvto1C_ru | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Статус: Catalog_СтатусыЗаказаПокупателя_AlfaAvto1C_ru | null | DeferredContent;
}
export interface AccumulationRegister__ЛВГ_ТюменскийТовар {
    Recorder_Key: string;
    RecordSet: Array<AccumulationRegister__ЛВГ_ТюменскийТовар_RowType>;
}
export interface AccumulationRegister__ЛВГ_ТюменскийТовар_RecordType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Recorder: Document_ПоступлениеТоваров | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Партия: Document_ПоступлениеТоваров | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface AccumulationRegister_АвтомобилиДляТестДрайва {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_АвтомобилиДляТестДрайва_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_АвтомобилиДляТестДрайва_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ПодразделениеКомпании_Key: string | null;
    Модель_Key: string | null;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    Количество: number | null;
    МаксимальныйПробег: string | null;
    МаксимальнаяПродолжительностьЭксплуатации: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Актив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_АвтомобилиОтданные {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_АвтомобилиОтданные_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_АвтомобилиОтданные_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СуммаСебестоимостиУпр: string | null;
    СуммаСебестоимостиРегл: string | null;
    ХозОперация_Key: string | null;
    СуммаПродажи: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_БонусныеБаллы {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БонусныеБаллы_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БонусныеБаллы_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    БонуснаяКарта_Key: string | null;
    ДатаСписанияБонусов: string | null;
    Количество: string | null;
    КоличествоКНачислению: string | null;
    ХозОперация_Key: string | null;
    БонуснаяПрограмма_Key: string | null;
    Recorder_Type: string;
    БонуснаяКарта: Catalog_Карточки | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    БонуснаяПрограмма: Catalog_БонусныеПрограммы | null | DeferredContent;
}
export interface AccumulationRegister_БюджетДДС {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетДДС_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетДДС_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СтатьяДДС_Key: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    Recorder_Type: string;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
}
export interface AccumulationRegister_БюджетЗакупок {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетЗакупок_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетЗакупок_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Номенклатура: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    Recorder_Type: string;
    Номенклатура_Type: string | null;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface AccumulationRegister_БюджетЗакупокАвтомобилей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетЗакупокАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетЗакупокАвтомобилей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ХозОперация_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    Recorder_Type: string;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_БюджетОказанияУслугПоАвтоработам {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетОказанияУслугПоАвтоработам_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетОказанияУслугПоАвтоработам_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Авторабота_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    Recorder_Type: string;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
}
export interface AccumulationRegister_БюджетПродажАвтомобилей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_БюджетПродажАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетПродажАвтомобилей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ХозОперация_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СебестоимостьУпр: string | null;
    Recorder_Type: string;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ВзаиморасчетыКомпании {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ВзаиморасчетыКомпании_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ВзаиморасчетыКомпании_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаБаз: string | null;
    ХозОперация_Key: string | null;
    ВидОперации: string | null;
    Recorder_Type: string;
    Сделка_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ВыработкаСотрудников {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ВыработкаСотрудников_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ВыработкаСотрудников_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Сотрудник_Key: string | null;
    Работа_Key: string | null;
    ВидРемонта_Key: string | null;
    Цех_Key: string | null;
    Автомобиль_Key: string | null;
    ДокументПродажи_Key: string | null;
    Количество: string | null;
    КоличествоНормочасов: string | null;
    СуммаУпр: string | null;
    СуммаУпрСоСкидкой: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    Работа: Catalog_Автоработы | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ДокументПродажи: Document_ЗаказНаряд | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ГТДПартийТоваровКомпании {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ГТДПартийТоваровКомпании_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ГТДПартийТоваровКомпании_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ДенежныеСредстваКомпании {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ДенежныеСредстваКомпании_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ДенежныеСредстваКомпании_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    СтатьяДДС_Key: string | null;
    Recorder_Type: string;
    СтруктурнаяЕдиница_Type: string | null;
    Валюта: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
}
export interface AccumulationRegister_ДоходыИРасходы {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ДоходыИРасходы_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ДоходыИРасходы_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ДоходУпр: string | null;
    РасходУпр: string | null;
    ХозОперация_Key: string | null;
    СтатьяРаспределения_Key: string | null;
    Recorder_Type: string;
    СтатьяДоходовИРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяРаспределения: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface AccumulationRegister_Субподряд {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_Субподряд_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_Субподряд_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ЗаказНаряд_Key: string | null;
    Работа: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаУпр: string | null;
    Себестоимость: string | null;
    СуммаНДСВходящий: string | null;
    СебестоимостьУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Работа_Type: string | null;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ЗаказыАвтомобилей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ЗаказыАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыАвтомобилей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    Заказ: string | null;
    Количество: string | null;
    Резерв: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Заказ_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ЗаказыПокупателей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ЗаказыПокупателей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыПокупателей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент: string | null;
    Заказ: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    Заказано: string | null;
    Резерв: string | null;
    РезервСвободный: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    ВидОперации: string | null;
    ИдентификаторЗамены: string | null;
    Recorder_Type: string;
    Контрагент_Type: string | null;
    Заказ_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ЗаказыПоставщикамНаАвтомобили {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ЗаказыПоставщикамНаАвтомобили_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыПоставщикамНаАвтомобили_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ЗаказПоставщику: Document_ЗаказПоставщикуНаАвтомобиль | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_МаркировкаТоваровВПроизводстве {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_МаркировкаТоваровВПроизводстве_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_МаркировкаТоваровВПроизводстве_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Recorder_Type: string;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Автомобиль_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ОстаткиТоваровОрдерныйСклад {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ОстаткиТоваровОрдерныйСклад_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ОстаткиТоваровОрдерныйСклад_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЗаявкаНаХранениеШин: Document_ЗаявкаНаХранениеШин | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_ПартииТоваровКомпании {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ПартииТоваровКомпании_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ПартииТоваровКомпании_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Проект_Key: string | null;
    ДокументПродажи: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
    ДокументПродажи_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface AccumulationRegister_ПлатежныйКалендарь {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ПлатежныйКалендарь_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ПлатежныйКалендарь_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    СтатьяДДС_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    Сделка: string | null;
    ДокументПланирования: string | null;
    Поступление: string | null;
    Расход: string | null;
    ПоступлениеФакт: string | null;
    РасходФакт: string | null;
    Recorder_Type: string;
    СтруктурнаяЕдиница_Type: string | null;
    Сделка_Type: string | null;
    ДокументПланирования_Type: string | null;
    Валюта: Catalog_Валюты | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface AccumulationRegister_ПартииТоваровОтданные {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ПартииТоваровОтданные_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ПартииТоваровОтданные_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СуммаСебестоимостиУпр: string | null;
    СуммаСебестоимостиРегл: string | null;
    ХозОперация_Key: string | null;
    СуммаПродажи: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_Планирование {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_Планирование_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_Планирование_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ВидПлана_Key: string | null;
    ВидАналитикиПланирования1: string | null;
    ВидАналитикиПланирования2: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПлана1: string | null;
    ПоказательПлана2: string | null;
    ПоказательПлана3: string | null;
    ПоказательФакта1: string | null;
    ПоказательФакта2: string | null;
    ПоказательФакта3: string | null;
    ДатаНачала: string | null;
    ДатаКонца: string | null;
    Recorder_Type: string;
    ВидАналитикиПланирования1_Type: string | null;
    ВидАналитикиПланирования2_Type: string | null;
    ВидПлана: Catalog_ВидыПлановКомпании | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface AccumulationRegister_Продажи {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_Продажи_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_Продажи_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    Поставщик_Key: string | null;
    Покупатель_Key: string | null;
    СтатусПартии: string | null;
    ХозОперация_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании: string | null;
    СтавкаНДС_Key: string | null;
    Партия: string | null;
    Авторабота_Key: string | null;
    Проект_Key: string | null;
    ГТД_Key: string | null;
    ДокументПродажи: string | null;
    Количество: string | null;
    КоличествоНормочасов: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаУпр: string | null;
    СебестоимостьУпр: string | null;
    Себестоимость: string | null;
    СуммаНДСВходящий: string | null;
    Recorder_Type: string;
    СкладКомпании_Type: string | null;
    Партия_Type: string | null;
    ДокументПродажи_Type: string | null;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Поставщик: Catalog_Контрагенты | null | DeferredContent;
    Покупатель: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface AccumulationRegister_ПродажиАвтомобилей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ПродажиАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ПродажиАвтомобилей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Автомобиль_Key: string | null;
    ДокументПродажи: string | null;
    Поставщик_Key: string | null;
    Покупатель_Key: string | null;
    СтатусПартии: string | null;
    ХозОперация_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    СкладКомпании_Key: string | null;
    СтавкаНДС_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаУпр: string | null;
    СебестоимостьУпр: string | null;
    Себестоимость: string | null;
    СуммаНДСВходящий: string | null;
    Recorder_Type: string;
    ДокументПродажи_Type: string | null;
    Партия_Type: string | null;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Поставщик: Catalog_Контрагенты | null | DeferredContent;
    Покупатель: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface AccumulationRegister_ПрочиеАктивыВЭксплуатации {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_ПрочиеАктивыВЭксплуатации_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_ПрочиеАктивыВЭксплуатации_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ПодразделениеКомпании_Key: string | null;
    МОЛ_Key: string | null;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    Автомобиль_Key: string | null;
    БалансоваяСтоимость: string | null;
    БалансоваяСтоимостьУпр: string | null;
    СуммаАмортизации: string | null;
    СуммаАмортизацииУпр: string | null;
    СуммаОбслуживания: string | null;
    СуммаОбслуживанияУпр: string | null;
    Количество: string | null;
    ТипОбслуживания_Key: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ТипОбслуживания: Catalog_ТипыОбслуживания | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_РеализованныеТовары {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_РеализованныеТовары_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_РеализованныеТовары_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    СуммаУпр: string | null;
    СуммаПродажи: string | null;
    СуммаРегл: string | null;
    СуммаПродажиРегл: string | null;
    ХозОперация_Key: string | null;
    Вознаграждение: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_РеализованныеАвтомобили {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_РеализованныеАвтомобили_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_РеализованныеАвтомобили_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    СуммаУпр: string | null;
    СуммаПродажи: string | null;
    СуммаРегл: string | null;
    СуммаПродажиРегл: string | null;
    ХозОперация_Key: string | null;
    Вознаграждение: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister_тмбВнутренниеПартии {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_тмбВнутренниеПартии_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_тмбВнутренниеПартии_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Количество: string | null;
    Сумма: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя: string | null;
    ДатаСнятияРезерва: string | null;
    Количество: string | null;
    Recorder_Type: string;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface AccumulationRegister__ЛВГ_ЗаказыПоставщикам {
    Recorder: string;
    RecordSet: Array<AccumulationRegister__ЛВГ_ЗаказыПоставщикам_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЛВГ_ЗаказыПоставщикам_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    ЗаявкаНаЗаказПоставщику: string | null;
    ЗаказПокупателя_Key: string | null;
    КонтрагентПрайс: string | null;
    Количество: string | null;
    Резерв: string | null;
    Recorder_Type: string;
    ЗаявкаНаЗаказПоставщику_Type: string | null;
    КонтрагентПрайс_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЗаказПокупателя: Document_ЗаказПокупателя | null | DeferredContent;
}
export interface AccumulationRegister__ЛВГ_СобранныеЗаказы {
    Recorder_Key: string;
    RecordSet: Array<AccumulationRegister__ЛВГ_СобранныеЗаказы_RowType>;
}
export interface AccumulationRegister__ЛВГ_СобранныеЗаказы_RecordType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    РасходныйСкладскойОрдер_Key: string | null;
    Склад_Key: string | null;
    Кладовщик_Key: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    Recorder: Document__ЛВГ_ЗаказСобран | null | DeferredContent;
    РасходныйСкладскойОрдер: Document_РасходныйСкладскойОрдер | null | DeferredContent;
    Склад: Catalog_СкладыКомпании | null | DeferredContent;
    Кладовщик: Catalog_Пользователи | null | DeferredContent;
}
export interface AccumulationRegister_СкладскиеЗаказы {
    Recorder: string;
    RecordSet: Array<AccumulationRegister_СкладскиеЗаказы_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister_СкладскиеЗаказы_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_СкладПолучатель_Key: string | null;
    Заказано: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ЗаказПоставщику: Document_ЗаказПоставщику | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    _ЛВГ_СкладПолучатель: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути {
    Recorder: string;
    RecordSet: Array<AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    Склад_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    Количество: string | null;
    Recorder_Type: string;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Партия: Document_ПоступлениеТоваров | null | DeferredContent;
    Склад: Catalog_СкладыКомпании | null | DeferredContent;
    ЗаказПокупателя: Document_ЗаказПокупателя | null | DeferredContent;
}
export interface AccumulationRegister__ЛВГ_ТоварыЗаказанные {
    Recorder: string;
    RecordSet: Array<AccumulationRegister__ЛВГ_ТоварыЗаказанные_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЛВГ_ТоварыЗаказанные_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    Контрагент_Key: string | null;
    СкладПрибытия_Key: string | null;
    СкладПолучатель_Key: string | null;
    Заявка_Key: string | null;
    КоличествоЗаказа: string | null;
    КоличествоЗаявки: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    ЗаказПоставщику: Document_ЗаказПоставщику | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    СкладПрибытия: Catalog_СкладыКомпании | null | DeferredContent;
    СкладПолучатель: Catalog_СкладыКомпании | null | DeferredContent;
    Заявка: Document__ЛВГ_ЗаявкаНаПоступление | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface AccumulationRegister__ЕТС_распределениеДоставки {
    Recorder_Key: string;
    RecordSet: Array<AccumulationRegister__ЕТС_распределениеДоставки_RowType>;
}
export interface AccumulationRegister__ЕТС_распределениеДоставки_RecordType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    Количество: string | null;
    База: string | null;
    Сумма: string | null;
    ДокументБазы: string | null;
    Партия_Type: string | null;
    ДокументБазы_Type: string | null;
    Recorder: Document__ЕТС_Доставка | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface AccumulationRegister__ЕТС_оплатыПокупателей {
    Recorder: string;
    RecordSet: Array<AccumulationRegister__ЕТС_оплатыПокупателей_RowType>;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЕТС_оплатыПокупателей_RecordType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Организация_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    ДокументДолга: string | null;
    СкладКомпании_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ДокументПогашенияДолга: string | null;
    Recorder_Type: string;
    ДокументДолга_Type: string | null;
    ДокументПогашенияДолга_Type: string | null;
    Организация: Catalog_Организации | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЗаказПокупателя: Document_ЗаказПокупателя | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface InformationRegister_УРВ_ТабельноеВремя {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_УРВ_ТабельноеВремя_RowType>;
}
export interface InformationRegister_УРВ_ТабельноеВремя_RecordType {
    Recorder_Key: string | null;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    Сотрудник: string;
    Цех_Key: string;
    ВидИнтервала_Key: string;
    Часы: string | null;
    Сотрудник_Type: string;
    Recorder: Document_УРВ_Табель | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    ВидИнтервала: Catalog_ВидыИнтервалов | null | DeferredContent;
}
export interface InformationRegister_НеобходимостьВыгрузкиЗаказаНаСайт_AlfaAvto1C_ru {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_НеобходимостьВыгрузкиЗаказаНаСайт_AlfaAvto1C_ru_RowType>;
}
export interface InformationRegister_НеобходимостьВыгрузкиЗаказаНаСайт_AlfaAvto1C_ru_RecordType {
    Recorder_Key: string | null;
    LineNumber: string | null;
    Active: boolean | null;
    ЗаказПокупателяССайта_Key: string;
    Recorder: Document_ЗаказПокупателяССайта_AlfaAvto1C_ru | null | DeferredContent;
    ЗаказПокупателяССайта: Document_ЗаказПокупателяССайта_AlfaAvto1C_ru | null | DeferredContent;
}
export interface InformationRegister_ОграничениеАссортиментаПодразделения {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_ОграничениеАссортиментаПодразделения_RowType>;
}
export interface InformationRegister_ОграничениеАссортиментаПодразделения_RecordType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string;
    Номенклатура_Key: string;
    Состояние: string | null;
    Цена: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СтавкаНДС_Key: string | null;
    БазовыйАссортимент: boolean | null;
    Recorder: Document_ИзменениеАссортиментаПодразделения | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовНаценки {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_ПрайсЛистыКонтрагентовНаценки_RowType>;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовНаценки_RecordType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПрайсЛист_Key: string;
    ТипЦен_Key: string;
    ПодразделениеКомпании_Key: string;
    ТегПозиции: string;
    Производитель_Key: string;
    Наценка: string | null;
    ОкруглятьДо: string | null;
    Отменена: boolean | null;
    АлгоритмРасчетаЦены: string | null;
    Recorder: Document_ИзменениеЦен | null | DeferredContent;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовСкидки {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_ПрайсЛистыКонтрагентовСкидки_RowType>;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовСкидки_RecordType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПрайсЛист_Key: string;
    ТегПозиции: string;
    Производитель_Key: string;
    Скидка: string | null;
    Отменена: boolean | null;
    Recorder: Document_ИзменениеЦен | null | DeferredContent;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface InformationRegister_СвязьЗаказаССайтаСОсновнымЗаказомПокупателя_AlfaAvto1C_ru {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_СвязьЗаказаССайтаСОсновнымЗаказомПокупателя_AlfaAvto1C_ru_RowType>;
}
export interface InformationRegister_СвязьЗаказаССайтаСОсновнымЗаказомПокупателя_AlfaAvto1C_ru_RecordType {
    Recorder_Key: string | null;
    LineNumber: string | null;
    Active: boolean | null;
    ЗаказПокупателя_Key: string;
    Recorder: Document_ЗаказПокупателяССайта_AlfaAvto1C_ru | null | DeferredContent;
    ЗаказПокупателя: Document_ЗаказПокупателя | null | DeferredContent;
}
export interface InformationRegister_СостоянияДокументов {
    Recorder: string;
    RecordSet: Array<InformationRegister_СостоянияДокументов_RowType>;
    Recorder_Type: string;
}
export interface InformationRegister_СостоянияДокументов_RecordType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    Пользователь_Key: string;
    СтатусДокумента: string;
    Сумма: string | null;
    Комментарий: string | null;
    Recorder_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ТехническоеДиагностирование {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_ТехническоеДиагностирование_RowType>;
}
export interface InformationRegister_ТехническоеДиагностирование_RecordType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ДоговорПроведенияТехническогоОсмотра_Key: string;
    Автомобиль_Key: string;
    Номенклатура_Key: string;
    ХозОперация_Key: string;
    ТребованиеКТранспортномуСредству_Key: string;
    Выполнено: boolean | null;
    Значение: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
    Recorder: Document_ТехническоеДиагностирование | null | DeferredContent;
    ДоговорПроведенияТехническогоОсмотра: Document_ДоговорПроведенияТехническогоОсмотра | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ТребованиеКТранспортномуСредству: Catalog_ТребованияКТранспортнымСредствам | null | DeferredContent;
}
export interface InformationRegister_Цены {
    Recorder: string;
    RecordSet: Array<InformationRegister_Цены_RowType>;
    Recorder_Type: string;
}
export interface InformationRegister_Цены_RecordType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Номенклатура_Key: string;
    ХарактеристикаНоменклатуры_Key: string;
    ЕдиницаИзмерения_Key: string;
    ПодразделениеКомпании_Key: string;
    Контрагент_Key: string;
    Цена: string | null;
    _ЦенаМинимальная: string | null;
    Recorder_Type: string;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
}
export interface InformationRegister_ЦеныАвтомобилей {
    Recorder: string;
    RecordSet: Array<InformationRegister_ЦеныАвтомобилей_RowType>;
    Recorder_Type: string;
}
export interface InformationRegister_ЦеныАвтомобилей_RecordType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Автомобиль: string;
    ВариантКомплектации_Key: string;
    Цена: string | null;
    Recorder_Type: string;
    Автомобиль_Type: string;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface InformationRegister_ЦеныАвторабот {
    Recorder_Key: string;
    RecordSet: Array<InformationRegister_ЦеныАвторабот_RowType>;
}
export interface InformationRegister_ЦеныАвторабот_RecordType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Авторабота_Key: string;
    Модель_Key: string;
    ДоговорВзаиморасчетов_Key: string;
    Цех_Key: string;
    ВидРемонта_Key: string;
    Нормочас_Key: string | null;
    Валюта_Key: string | null;
    Цена: string | null;
    Recorder: Document_ИзменениеЦенАвторабот | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
    Нормочас: Catalog_Нормочасы | null | DeferredContent;
    Валюта: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_CheckList {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Описание: string | null;
    ТипЗначения: string | null;
    ЗначенияВыбора: string | null;
    ИспользоватьПриПечати: boolean | null;
    Parent: Catalog_CheckList | null | DeferredContent;
}
export interface Catalog_Автомобили {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    VIN: string | null;
    НаименованиеПолное: string | null;
    ГодВыпуска: string | null;
    Комментарий: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    НомерДвигателя: string | null;
    НомерКузова: string | null;
    НомерШасси: string | null;
    Цвет_Key: string | null;
    ЦветКод: string | null;
    ТипКузова_Key: string | null;
    ТипДвигателя_Key: string | null;
    ТипКПП_Key: string | null;
    ТипСалона_Key: string | null;
    НомерГаражный: string | null;
    Поставщик_Key: string | null;
    Продавец: string | null;
    ДатаНачалаГарантии: string | null;
    ВалютаУчета_Key: string | null;
    ДатаОкончанияГарантии: string | null;
    ОригинальныйVIN: string | null;
    Автор_Key: string | null;
    ДатаРегистрации: string | null;
    ВключатьВПрайсЛист: string | null;
    атИнформация_Base64Data: string | null;
    GUIDСайта: string | null;
    _ЛВГ_Водитель: string | null;
    Продавец_Type: string | null;
    атИнформация_Type: string | null;
    атИнформация: string | null;
    Parent: Catalog_Автомобили | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Цвет: Catalog_Цвета | null | DeferredContent;
    ТипКузова: Catalog_ТипыКузовов | null | DeferredContent;
    ТипДвигателя: Catalog_ТипыДвигателей | null | DeferredContent;
    ТипКПП: Catalog_ТипыКПП | null | DeferredContent;
    ТипСалона: Catalog_ТипыСалона | null | DeferredContent;
    Поставщик: Catalog_Контрагенты | null | DeferredContent;
    ВалютаУчета: Catalog_Валюты | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_Автоработы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Артикул: string | null;
    НаименованиеПолное: string | null;
    Номенклатура_Key: string | null;
    ВремяВыполнения: string | null;
    Комментарий: string | null;
    ЭтоОкраска: boolean | null;
    ЭтоДополнительноеПредложение: boolean | null;
    НормыВремени: Array<Catalog_Автоработы_НормыВремени_RowType>;
    Parent: Catalog_Автоработы | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface Catalog_Автоработы_НормыВремени {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ВремяВыполнения: string | null;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface Document__ЛВГ_КорректировкаЗаявки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Контрагент: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    Карточка_Key: string | null;
    ВидОплаты: string | null;
    КурсВалютыУпр: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Товары: Array<Document__ЛВГ_КорректировкаЗаявки_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document__ЛВГ_КорректировкаЗаявки_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаявкаНаХранениеШин {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Автомобиль_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    ДокументОснование_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Карточка_Key: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    Товары: Array<Document_ЗаявкаНаХранениеШин_Товары_RowType>;
    Шины: Array<Document_ЗаявкаНаХранениеШин_Шины_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаявкаНаХранениеШин_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаявкаНаХранениеШин_Шины {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Диск: string | null;
    Количество: number | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    РасположениеШины: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Примечание: string | null;
    Ячейка_Key: string | null;
    ИдентификаторКартинки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Catalog_АдресныеСокращения {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Уровень: number | null;
    Сокращение: string | null;
}
export interface Catalog_Банки {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Город: string | null;
    КоррСчет: string | null;
    Адрес: string | null;
    Телефоны: string | null;
    ГоловнойБанк_Key: string | null;
    Parent: Catalog_Банки | null | DeferredContent;
    ГоловнойБанк: Catalog_Банки | null | DeferredContent;
}
export interface InformationRegister_ИнтерьерыСалона {
    ВариантКомплектации_Key: string;
    ТипСалона_Key: string;
    Цвет_Key: string;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    ТипСалона: Catalog_ТипыСалона | null | DeferredContent;
    Цвет: Catalog_Цвета | null | DeferredContent;
}
export interface Catalog_БанковскиеСчета {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner: string | null;
    DeletionMark: boolean | null;
    ВидСчета: string | null;
    НомерСчета: string | null;
    ВалютаДенежныхСредств_Key: string | null;
    Банк_Key: string | null;
    БанкДляРасчетов_Key: string | null;
    МесяцПрописью: boolean | null;
    ДатаОткрытия: string | null;
    ДатаЗакрытия: string | null;
    НомерИДатаРазрешения: string | null;
    СуммаБезКопеек: boolean | null;
    Подразделение_Key: string | null;
    Owner_Type: string | null;
    ВалютаДенежныхСредств: Catalog_Валюты | null | DeferredContent;
    Банк: Catalog_Банки | null | DeferredContent;
    БанкДляРасчетов: Catalog_Банки | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Catalog_БонусныеПрограммы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    КратностьБонусов: string | null;
    ОтсрочкаНачисленияБонусныхБаллов: number | null;
    СрокСгоранияБонусов: number | null;
    ЗапретНачисленияПриОплатеБонусами: boolean | null;
    СрокНапоминанияПередСгораниемБонусов: number | null;
    ИспользоватьSMSРассылку: boolean | null;
    ИспользоватьEMailРассылку: boolean | null;
    ВалютаБонуса_Key: string | null;
    ОбработкаРасчета_Base64Data: string | null;
    ОбработкаРасчетаЗагружена: boolean | null;
    ПроцентНачисленияБонусов: string | null;
    МаксимальныйПроцентОплатыБонусами: string | null;
    УчитыватьОплатуБонусамиПриНачислении: boolean | null;
    ОкруглятьПоАрифметическимПравилам: boolean | null;
    Точность: number | null;
    ПравилаНачисленияБонусов: Array<Catalog_БонусныеПрограммы_ПравилаНачисленияБонусов_RowType>;
    ПравилаСписанияБонусов: Array<Catalog_БонусныеПрограммы_ПравилаСписанияБонусов_RowType>;
    ОбработкаРасчета_Type: string | null;
    ОбработкаРасчета: string | null;
    Parent: Catalog_БонусныеПрограммы | null | DeferredContent;
    ВалютаБонуса: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_БонусныеПрограммы_ПравилаНачисленияБонусов {
    Ref_Key: string;
    LineNumber: string;
    Группа: string | null;
    Процент: string | null;
    Группа_Type: string | null;
}
export interface Catalog_БонусныеПрограммы_ПравилаСписанияБонусов {
    Ref_Key: string;
    LineNumber: string;
    Группа: string | null;
    Процент: string | null;
    Группа_Type: string | null;
}
export interface InformationRegister_ПараметрыПланирования {
    Подразделение_Key: string;
    ХозОперация_Key: string;
    СценарийПланирования_Key: string;
    ПорядокВвода: number | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
}
export interface Catalog_Валюты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
    ПараметрыПрописиНаРусском: string | null;
}
export interface InformationRegister_ДеревоКоммуникатораАРМ {
    Пользователь_Key: string;
    Наименование: string;
    Родитель: string;
    КоличествоВсего: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_ВариантыКомплектации {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
    Артикул: string | null;
    НаименованиеПолное: string | null;
    ТипКузова_Key: string | null;
    ТипДвигателя_Key: string | null;
    ТипКПП_Key: string | null;
    ВалютаУчета_Key: string | null;
    МежсервисныйИнтервалТО: string | null;
    МежсервисныйПробегТО: string | null;
    Owner: Catalog_Модели | null | DeferredContent;
    ТипКузова: Catalog_ТипыКузовов | null | DeferredContent;
    ТипДвигателя: Catalog_ТипыДвигателей | null | DeferredContent;
    ТипКПП: Catalog_ТипыКПП | null | DeferredContent;
    ВалютаУчета: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_ВариантыОтветовОпросов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
    ОценкаОтвета: string | null;
    ТребуетРазвернутыйОтвет: boolean | null;
}
export interface Catalog_ВариантыОтчетов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    DeletionMark: boolean | null;
    ИмяОтчета: string | null;
    КлючОтчета: string | null;
    ПредставлениеОтчета: string | null;
    КлючВарианта: string | null;
    Автор_Key: string | null;
    Настройки_Base64Data: string | null;
    Описание: string | null;
    НазначениеДоступа: string | null;
    ОбъектДоступа: string | null;
    ЭтоПредопределенный: boolean | null;
    ПользовательскаяНастройка: boolean | null;
    ВариантЗагрузкиПериода: string | null;
    Настройки_Type: string | null;
    ОбъектДоступа_Type: string | null;
    Настройки: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_ВидыВзаимоотношений {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ВидыИнтервалов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Мнемоника: string | null;
    РабочийИнтервал: boolean | null;
    Parent: Catalog_ВидыИнтервалов | null | DeferredContent;
}
export interface Catalog_ПодтверждающиеДокументы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner: string | null;
    DeletionMark: boolean | null;
    ВидПодтверждающегоДокумента: string | null;
    Серия: string | null;
    Номер: string | null;
    ДатаВыдачи: string | null;
    ДатаОкончания: string | null;
    КемВыдан: string | null;
    НомерБланка: string | null;
    Текущий: boolean | null;
    Устаревший: boolean | null;
    Комментарий: string | null;
    ДокументДоверенности_Key: string | null;
    Контрагент_Key: string | null;
    Организация_Key: string | null;
    Лицензия_Key: string | null;
    СуммаДокумента: string | null;
    ВалютаДокумента_Key: string | null;
    НомерВРеестреОператоровТО: string | null;
    Товары: Array<Catalog_ПодтверждающиеДокументы_Товары_RowType>;
    Owner_Type: string | null;
    ДокументДоверенности: Catalog_ПодтверждающиеДокументы | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    Лицензия: Catalog_ПодтверждающиеДокументы | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_ПодтверждающиеДокументы_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Catalog_ВидыКонтактнойИнформации {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Тип: string | null;
}
export interface Catalog_ВидыНалоговИПлатежейВБюджет {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ВидыОтметокВремени {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Цвет_Base64Data: string | null;
    Цвет_Type: string | null;
    Цвет: string | null;
}
export interface Catalog_ВидыПлановКомпании {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ПериодичностьПланирования: string | null;
    ВидОбъектаПланирования_Key: string | null;
    ВидАналитикиПланирования1_Key: string | null;
    ВидАналитикиПланирования2_Key: string | null;
    ПоказательПлана1: string | null;
    ПоказательПлана2: string | null;
    ПоказательПлана3: string | null;
    ПараметрыПлана: Array<Catalog_ВидыПлановКомпании_ПараметрыПлана_RowType>;
    БазовыеПланы: Array<Catalog_ВидыПлановКомпании_БазовыеПланы_RowType>;
    Подразделения: Array<Catalog_ВидыПлановКомпании_Подразделения_RowType>;
    ОтчетыИОбработки: Array<Catalog_ВидыПлановКомпании_ОтчетыИОбработки_RowType>;
    Parent: Catalog_ВидыПлановКомпании | null | DeferredContent;
}
export interface Catalog_ВидыПлановКомпании_ПараметрыПлана {
    Ref_Key: string;
    LineNumber: string;
    ВидПараметра_Key: string | null;
    ТипЗначения: string | null;
}
export interface Catalog_ВидыПлановКомпании_БазовыеПланы {
    Ref_Key: string;
    LineNumber: string;
    ВидПлана_Key: string | null;
    ВидЗависимости: string | null;
    ОбъектПланированияПоАналитике: number | null;
    ВыборОбъектаПланированияПоАналитике: string | null;
    ВидПлана: Catalog_ВидыПлановКомпании | null | DeferredContent;
}
export interface Catalog_ВидыПлановКомпании_Подразделения {
    Ref_Key: string;
    LineNumber: string;
    Подразделение_Key: string | null;
    ОтсрочкаПлана: string | null;
    ОтсрочкаФакта: string | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Catalog_ВидыПлановКомпании_ОтчетыИОбработки {
    Ref_Key: string;
    LineNumber: string;
    Наименование: string | null;
    ВидОбъекта: number | null;
    ПутьКОбъекту: string | null;
    ФлагЗаполненияПлана: boolean | null;
    ФлагПроверкиПлана: boolean | null;
    ФлагЗаполненияФакта: boolean | null;
    ВыборВидаОбъекта: string | null;
}
export interface Catalog_ВидыПлатежей {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Авторизатор_Key: string | null;
    Контрагент_Key: string | null;
    Договор_Key: string | null;
    Обработка_Base64Data: string | null;
    ОбработкаПлатежей: string | null;
    ТаблицаСоответствий: Array<Catalog_ВидыПлатежей_ТаблицаСоответствий_RowType>;
    Обработка_Type: string | null;
    Обработка: string | null;
    Авторизатор: Catalog_Оборудование | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Договор: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Catalog_ВидыПлатежей_ТаблицаСоответствий {
    Ref_Key: string;
    LineNumber: string;
    КодыОператора: string | null;
    Платеж_Key: string | null;
    Платеж: Catalog_Номенклатура | null | DeferredContent;
}
export interface Catalog_ВидыПрайсЛистов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ФлагУникальности: boolean | null;
}
export interface Document_РазукомплектацияАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_РазукомплектацияАвтомобилей_Товары_RowType>;
    Опции: Array<Document_РазукомплектацияАвтомобилей_Опции_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_РазукомплектацияАвтомобилей_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_РазукомплектацияАвтомобилей_Опции {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    КоличествоОпций: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Catalog_ВидыРемонта {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ТипРемонта: string | null;
    НаСебестоимость: boolean | null;
    СтатьяРасходаДетали_Key: string | null;
    СтатьяДоходаДетали_Key: string | null;
    СтатьяДоходаРаботы_Key: string | null;
    ТехОбслуживание: boolean | null;
    ВыработкаСотрудниковПоВыполнениюЗаказНаряда: boolean | null;
    ОсвобожденОтНДСРаботы: boolean | null;
    ОсвобожденОтНДС: boolean | null;
    ОтправлятьУведомления: boolean | null;
    ШаблонПриЗаписиНаРемонт_Key: string | null;
    ШаблонПриОтменеЗаявки_Key: string | null;
    ВремяНачалаОтправки: string | null;
    ВремяОкончанияОтправки: string | null;
    ОтправлятьЗаВремя: number | null;
    Гарантия: Array<Catalog_ВидыРемонта_Гарантия_RowType>;
    Работы: Array<Catalog_ВидыРемонта_Работы_RowType>;
    НастройкаУведомлений: Array<Catalog_ВидыРемонта_НастройкаУведомлений_RowType>;
    СтатьяРасходаДетали: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяДоходаДетали: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяДоходаРаботы: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    ШаблонПриЗаписиНаРемонт: Catalog_ШаблоныТекстовыхСообщений | null | DeferredContent;
    ШаблонПриОтменеЗаявки: Catalog_ШаблоныТекстовыхСообщений | null | DeferredContent;
}
export interface Catalog_ВидыРемонта_Гарантия {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Модель: Catalog_Модели | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Catalog_ВидыРемонта_Работы {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    Количество: string | null;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
}
export interface Catalog_ВидыРемонта_НастройкаУведомлений {
    Ref_Key: string;
    LineNumber: string;
    СостояниеЗаказНаряда_Key: string | null;
    ШаблонСообщения_Key: string | null;
    СостояниеЗаказНаряда: Catalog_ВидыСостоянийЗаказНарядов | null | DeferredContent;
    ШаблонСообщения: Catalog_ШаблоныТекстовыхСообщений | null | DeferredContent;
}
export interface Catalog_ВидыСостоянийЗаказНарядов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Порядок: string | null;
    Цвет_Base64Data: string | null;
    НедоступноДляВыбора: boolean | null;
    Цвет_Type: string | null;
    Цвет: string | null;
}
export interface Document_КорректировкаПоступления {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Сделка: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СкладКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Карточка_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    Проект_Key: string | null;
    ВидОплаты: string | null;
    СуммаДокумента: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    Товары: Array<Document_КорректировкаПоступления_Товары_RowType>;
    КодыМаркировки: Array<Document_КорректировкаПоступления_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Сделка_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_КорректировкаПоступления_Товары {
    Ref_Key: string;
    LineNumber: string;
    ПоДокументуРеализации: boolean | null;
    Подтверждение: boolean | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоДоКорректировки: string | null;
    КоличествоРазница: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияПоДокументуРеализации_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоДокументуРеализации: string | null;
    Цена: string | null;
    ЦенаРозничная: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаНДСДоКорректировки: string | null;
    СуммаНДСРазница: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаРозничная: string | null;
    СуммаРозничнаяПоДокументуРеализации: string | null;
    СуммаРозничнаяДоКорректировки: string | null;
    СуммаРозничнаяРазница: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаВсегоРазница: string | null;
    Источник: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЕдиницаИзмеренияПоДокументуРеализации: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоДокументуРеализации: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_КорректировкаПоступления_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
    Возврат: boolean | null;
}
export interface Catalog_ВнешниеПечатныеФормы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Объект: string | null;
    ПутьКВнешнемуФайлу: string | null;
    Хранилище_Base64Data: string | null;
    ХранитьВоВнешнемФайле: boolean | null;
    ВерсияФормы: string | null;
    ВидОбработки: string | null;
    ДляВсехДокументов: boolean | null;
    Принадлежность: Array<Catalog_ВнешниеПечатныеФормы_Принадлежность_RowType>;
    Хранилище_Type: string | null;
    Хранилище: string | null;
    Parent: Catalog_ВнешниеПечатныеФормы | null | DeferredContent;
}
export interface Catalog_ВнешниеПечатныеФормы_Принадлежность {
    Ref_Key: string;
    LineNumber: string;
    ПредставлениеОбъекта: string | null;
    ИмяТабличнойЧастиПредставление: string | null;
    ИмяОбъекта: string | null;
    ИмяТабличнойЧасти: string | null;
    НастройкиПостроителяОтбор_Base64Data: string | null;
    ПредставлениеОтбораПостроителя: string | null;
    НастройкиПостроителяОтбор_Type: string | null;
    НастройкиПостроителяОтбор: string | null;
}
export interface Catalog_ВозраженияИПричиныОтказов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Комментарий: string | null;
}
export interface Catalog_ВозрастныеГруппы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    НачалоИнтервала: number | null;
    КонецИнтервала: number | null;
    Комментарий: string | null;
}
export interface Catalog_ГрафикиРаботы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Периодичность: string | null;
    ДатаНачала: string | null;
    Фиксированный: boolean | null;
    СменаПоУмолчанию_Key: string | null;
    НачалоРабочегоВремениПоУмолчанию: string | null;
    КонецРабочегоВремениПоУмолчанию: string | null;
    ПродолжительностьПоУмолчанию: string | null;
    Смещение: Array<Catalog_ГрафикиРаботы_Смещение_RowType>;
    СменаПоУмолчанию: Catalog_Смены | null | DeferredContent;
}
export interface Catalog_ГрафикиРаботы_Смещение {
    Ref_Key: string;
    LineNumber: string;
    НомерДня: number | null;
    Смена_Key: string | null;
    НачалоРабочегоВремени: string | null;
    КонецРабочегоВремени: string | null;
    Продолжительность: string | null;
    ВидДня: string | null;
    Банковский: boolean | null;
    Исключение: boolean | null;
    Комментарий: string | null;
    Смена: Catalog_Смены | null | DeferredContent;
}
export interface Document_КорректировкаЗаказаПоставщику {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    Комментарий: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование_Key: string | null;
    Контрагент_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_КорректировкаЗаказаПоставщику_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДокументОснование: Document_ЗаказПоставщику | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_КорректировкаЗаказаПоставщику_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Catalog_ГруппыПисемЭлектроннойПочты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    Owner: Catalog_УчетныеЗаписиЭлектроннойПочты | null | DeferredContent;
    Parent: Catalog_ГруппыПисемЭлектроннойПочты | null | DeferredContent;
}
export interface Catalog_ГруппыТоваровОборудования {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    РежимЗаполнения: number | null;
    АвтоматическиЗаполнятьНовымТоваром: boolean | null;
    ОграниченияЗаполненияГруппы: Array<Catalog_ГруппыТоваровОборудования_ОграниченияЗаполненияГруппы_RowType>;
}
export interface Catalog_ГруппыТоваровОборудования_ОграниченияЗаполненияГруппы {
    Ref_Key: string;
    LineNumber: string;
    ТипГруппаНоменклатуры: string | null;
    ТипГруппаНоменклатуры_Type: string | null;
}
export interface Document_ВозвратОтПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    Карточка_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Менеджер_Key: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Товары: Array<Document_ВозвратОтПокупателя_Товары_RowType>;
    КодыМаркировки: Array<Document_ВозвратОтПокупателя_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ВозвратОтПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ДокументПродажи: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    Себестоимость: string | null;
    ГТД_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    ДокументПродажи_Type: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ВозвратОтПокупателя_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_ГТД {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Страна_Key: string | null;
    Страна: Catalog_КлассификаторСтранМира | null | DeferredContent;
}
export interface Catalog_Действия {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Действие: string | null;
    Комментарий: string | null;
    ПредставлениеДействия: string | null;
    Автотекст: boolean | null;
}
export interface InformationRegister_КурсыВалют {
    Period: string;
    Валюта_Key: string;
    Курс: string | null;
    Кратность: string | null;
    Валюта: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_ДействияНаЗначимыеСобытия {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
    ВидДействия: string | null;
    ДатаАктуальности: string | null;
    ДатаНапоминания: string | null;
    ДатаНапоминанияПроизвольныйКод: string | null;
    ДатаНапоминанияПутьКДанным: string | null;
    жрДанные: string | null;
    жрДанныеПроизвольныйКод: string | null;
    жрДанныеПутьКДанным: string | null;
    жрКомментарий: string | null;
    жрКомментарийПроизвольныйКод: string | null;
    жрОбъектМетаданных: string | null;
    жрОбъектМетаданныхИмяОбъекта: string | null;
    жрОбъектМетаданныхПроизвольныйКод: string | null;
    жрСобытие: string | null;
    жрСобытиеПроизвольныйКод: string | null;
    жрУровеньВажности: string | null;
    ЗадействоватьВводНаОсновании: boolean | null;
    ЗаполнитьРеквизитыПоУмолчанию: boolean | null;
    ОтправитьSMS: boolean | null;
    Порядок: number | null;
    ПредставлениеТипаОбъекта: string | null;
    ПрикрепленныйОбъект: string | null;
    ПрикрепленныйОбъектПроизвольныйКод: string | null;
    ПрикрепленныйОбъектПутьКДанным: string | null;
    ПровестиДокумент: boolean | null;
    ПроизвольныйКод: string | null;
    Содержание: string | null;
    СодержаниеПроизвольныйКод: string | null;
    СрокДоНачала: string | null;
    ТемаНапоминания: string | null;
    ТемаНапоминанияПроизвольныйКод: string | null;
    ТемаНапоминанияПутьКДанным: string | null;
    ТипОбъекта: string | null;
    ТипПериода: string | null;
    УдалитьПоИстеченииСрока: boolean | null;
    ШаблонИдентификатор: string | null;
    ШаблонОбъект_Key: string | null;
    эпАвтор: string | null;
    эпАвторПроизвольныйКод: string | null;
    эпАвторПутьКДанным: string | null;
    эпВажность: string | null;
    эпВажностьПроизвольныйКод: string | null;
    эпВариантЗаписи: string | null;
    эпКомментарий: string | null;
    эпКомментарийПроизвольныйКод: string | null;
    эпТекстПисьма: string | null;
    эпТекстПисьмаПроизвольныйКод: string | null;
    эпТема: string | null;
    эпТемаПроизвольныйКод: string | null;
    эпУчетнаяЗапись: string | null;
    эпУчетнаяЗаписьПроизвольныйКод: string | null;
    эпУчетнаяЗаписьПутьКДанным: string | null;
    эпФорматТекста: string | null;
    КонецПериода: number | null;
    ВидПериода: number | null;
    Соответствия: Array<Catalog_ДействияНаЗначимыеСобытия_Соответствия_RowType>;
    ПолучателиНапоминания: Array<Catalog_ДействияНаЗначимыеСобытия_ПолучателиНапоминания_RowType>;
    ПолучателиПисьма: Array<Catalog_ДействияНаЗначимыеСобытия_ПолучателиПисьма_RowType>;
    ДатаНапоминания_Type: string | null;
    жрДанные_Type: string | null;
    ПрикрепленныйОбъект_Type: string | null;
    эпАвтор_Type: string | null;
    эпВажность_Type: string | null;
    эпУчетнаяЗапись_Type: string | null;
    Owner: Catalog_ЗначимыеСобытия | null | DeferredContent;
    ШаблонОбъект: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_ДействияНаЗначимыеСобытия_Соответствия {
    Ref_Key: string;
    LineNumber: string;
    ПредставлениеРеквизита: string | null;
    РеквизитОбъекта: string | null;
    ВидПравила: string | null;
    Правило: string | null;
    ПутьКДанным: string | null;
    ПроизвольныйКод: string | null;
    Правило_Type: string | null;
}
export interface Catalog_ДействияНаЗначимыеСобытия_ПолучателиНапоминания {
    Ref_Key: string;
    LineNumber: string;
    ВидПравила: string | null;
    Значение: string | null;
    ПутьКДанным: string | null;
    ПроизвольныйКод: string | null;
    Значение_Type: string | null;
}
export interface Catalog_ДействияНаЗначимыеСобытия_ПолучателиПисьма {
    Ref_Key: string;
    LineNumber: string;
    ВидПравила: string | null;
    АдресЭлектроннойПочты: string | null;
    ПроизвольныйКод: string | null;
    Представление: string | null;
    КодГруппыАдреса: string | null;
    СсылкаНаОбъект_Key: string | null;
    СсылкаНаОбъект: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_ТехническоеДиагностирование {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ПредставительКонтрагента_Key: string | null;
    ДокументОснование: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ХозОперация_Key: string | null;
    Автомобиль: string | null;
    Пробег: string | null;
    ТипПриводаТормознойСистемы: string | null;
    МаркаШин: string | null;
    МассаБезНагрузки: string | null;
    РазрешеннаяМаксимальнаяМасса: string | null;
    ТипТоплива: string | null;
    СрокОкончанияДействияТО: string | null;
    СрокПовторногоТО: string | null;
    IDДублирования: string | null;
    КатегорияТС: string | null;
    МаркаТахографа: string | null;
    МодельТахографа: string | null;
    СерийныйНомерТахографа: string | null;
    Требования: Array<Document_ТехническоеДиагностирование_Требования_RowType>;
    ДокументОснование_Type: string | null;
    Автомобиль_Type: string | null;
    КатегорияТС_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ПредставительКонтрагента: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ТехническоеДиагностирование_Требования {
    Ref_Key: string;
    LineNumber: string;
    ТребованиеКТранспортномуСредству_Key: string | null;
    Выполнено: boolean | null;
    Значение: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
    ВыполненоНаПервичном: boolean | null;
    ТребованиеКТранспортномуСредству: Catalog_ТребованияКТранспортнымСредствам | null | DeferredContent;
}
export interface Catalog_Дефекты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Комментарий: string | null;
    Parent: Catalog_Дефекты | null | DeferredContent;
}
export interface Catalog_КатегорииТранспортныхСредств {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    КодПоКлассификатору: string | null;
    Периодичность: number | null;
    Parent: Catalog_КатегорииТранспортныхСредств | null | DeferredContent;
}
export interface Catalog_ДоговорыВзаиморасчетов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    АвтоЗакрытиеСделок: boolean | null;
    ВалютаВзаиморасчетов_Key: string | null;
    ВидДоговора: string | null;
    ВидОплаты: string | null;
    ДатаКонца: string | null;
    ДатаНачала: string | null;
    Комментарий: string | null;
    МаксимальныйКредит: string | null;
    НомерДоговора: string | null;
    Организация_Key: string | null;
    ОсновнойПроект_Key: string | null;
    ТипСкидкиНаценкиРабот_Key: string | null;
    Подразделение_Key: string | null;
    ТипСуммыКомиссии: number | null;
    ПроцентКомиссионногоВознаграждения: string | null;
    СуммаКомиссионногоВознаграждения: string | null;
    ПроцентПредоплаты: string | null;
    СрокОплатыЗадолженности: number | null;
    ТипСкидкиНаценки_Key: string | null;
    ТипЦенПокупки_Key: string | null;
    ТипЦенПродажи_Key: string | null;
    ТипЦенРабот_Key: string | null;
    КомиссияОтчетНаОснованииПродаж: boolean | null;
    Автор_Key: string | null;
    ДатаСоздания: string | null;
    ДляАвтосервиса: boolean | null;
    ДляАвтосалона: boolean | null;
    Внутренний: boolean | null;
    ТипДоговора: string | null;
    Основной: boolean | null;
    ОтменаКонтроляСуммыКредита: boolean | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    СтатьяДДС_Key: string | null;
    ИННПоставщика: string | null;
    НаименованиеПоставщика: string | null;
    ТелефонПоставщика: string | null;
    ПризнакАгента: string | null;
    СтатьяДоходовРасходов_Key: string | null;
    Owner: Catalog_Контрагенты | null | DeferredContent;
    Parent: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаВзаиморасчетов: Catalog_Валюты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ОсновнойПроект: Catalog_Проекты | null | DeferredContent;
    ТипСкидкиНаценкиРабот: Catalog_ТипыСкидок | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипСкидкиНаценки: Catalog_ТипыСкидок | null | DeferredContent;
    ТипЦенПокупки: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенПродажи: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    СтатьяДоходовРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface InformationRegister_СвязьКонтрагентаСМенджером {
    Контрагент_Key: string;
    Менеджер_Key: string;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Менеджер: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_Должности {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Псевдоним: string | null;
    Работы: Array<Catalog_Должности_Работы_RowType>;
    Parent: Catalog_Должности | null | DeferredContent;
}
export interface Catalog_Должности_Работы {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
}
export interface InformationRegister_CRM_НастройкиCLON {
    CLONServerIP: string;
    CLONType: string;
    CLONServerPort: string | null;
    CLONServerLogin: string | null;
    CLONServerPassword: string | null;
}
export interface Catalog_ДополнительныеКодыAudatex {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    КодПоКлассификатору: string | null;
    ТипНачисления: string | null;
    ТипРаспределения: string | null;
    Комментарий: string | null;
    СкидкаНаценка: boolean | null;
    БазаДляРасчета: string | null;
    ПриоритетКода: number | null;
    Parent: Catalog_ДополнительныеКодыAudatex | null | DeferredContent;
}
export interface Document_ИзменениеЦенОпций {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    РасчетЦенОт: string | null;
    БазовыйТипЦен_Key: string | null;
    ДокументОснование: string | null;
    ПроцентНаценки: string | null;
    ОкруглятьДо: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДатаНачалаДействия: string | null;
    Опции: Array<Document_ИзменениеЦенОпций_Опции_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    БазовыйТипЦен: Catalog_ТипыЦен | null | DeferredContent;
}
export interface Document_ИзменениеЦенОпций_Опции {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Опция_Key: string | null;
    ЦенаБазовая: string | null;
    ПроцентНаценки: string | null;
    Цена: string | null;
    СуммаНаценки: string | null;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Опция: Catalog_Опции | null | DeferredContent;
}
export interface Catalog_ДополнительныеСтатьиПланирования {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ЕдиницыИзмерения {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner: string | null;
    DeletionMark: boolean | null;
    ЕдиницаПоКлассификатору_Key: string | null;
    Коэффициент: string | null;
    Вес: string | null;
    Точность: number | null;
    Объем: string | null;
    Owner_Type: string | null;
    ЕдиницаПоКлассификатору: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
}
export interface Catalog_Цеха {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    СкладКомпании_Key: string | null;
    Мастер_Key: string | null;
    Комментарий: string | null;
    ГрафикРаботы_Key: string | null;
    ЦехДляАнализаЭффиктивности_Key: string | null;
    ИспользуетсяВУРВ: boolean | null;
    Parent: Catalog_Цеха | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Мастер: Catalog_Сотрудники | null | DeferredContent;
    ГрафикРаботы: Catalog_ГрафикиРаботы | null | DeferredContent;
    ЦехДляАнализаЭффиктивности: Catalog_Цеха | null | DeferredContent;
}
export interface Catalog_ЗначенияСвойств {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
}
export interface InformationRegister_Замены {
    АртикулДляПоиска: string;
    АртикулЗаменыДляПоиска: string;
    Производитель_Key: string;
    Группа: string | null;
    Количество: string | null;
    ДатаЗамены: string | null;
    ДатаОбновления: string | null;
    Описание: string | null;
    Артикул: string | null;
    АртикулЗамены: string | null;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface Document_ПереразмещениеТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    СкладПолучатель_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПереразмещениеТоваров_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    СкладПолучатель: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПереразмещениеТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмеренияНовая_Key: string | null;
    ЯчейкаНовая_Key: string | null;
    КоличествоБазовоеНовое: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Ячейка_Key: string | null;
    КоличествоБазовое: string | null;
    Коэффициент: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЗаявкаНаХранениеШин: Document_ЗаявкаНаХранениеШин | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмеренияНовая: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЯчейкаНовая: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Catalog_ЗначимыеСобытия {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Источник: string | null;
    Событие: string | null;
    ПредставлениеИсточника: string | null;
    РежимВыполнения: string | null;
    ТолькоНовыйОбъект: boolean | null;
    Активность: boolean | null;
    ТолькоНаКлиенте: boolean | null;
    Условия: Array<Catalog_ЗначимыеСобытия_Условия_RowType>;
    Parent: Catalog_ЗначимыеСобытия | null | DeferredContent;
}
export interface Catalog_ЗначимыеСобытия_Условия {
    Ref_Key: string;
    LineNumber: string;
    Использование: boolean | null;
    ВидУсловия: boolean | null;
    Представление: string | null;
    ПутьКДанным: string | null;
    ТекстПроизвольногоУсловия: string | null;
    ВидСравнения: string | null;
    ЗначениеСравнения: string | null;
    ЗначениеСравнения_Type: string | null;
}
export interface Catalog_ИсточникиЗапроса {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Document_РасходныйКассовыйОрдер {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументОснование: string | null;
    Сделка: string | null;
    КассаКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СтатьяДДС_Key: string | null;
    Выдать: string | null;
    Основание: string | null;
    Приложение: string | null;
    ПоДокументу: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    КурсВалютыУпр: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДокументПланирования_Key: string | null;
    ДляПробитияНаФР: boolean | null;
    ФР_Key: string | null;
    КассаККМ_Key: string | null;
    СкладКомпании_Key: string | null;
    НомерСмены: string | null;
    ДатаФР: string | null;
    НомерЧека: string | null;
    НомерДокумента: string | null;
    ТипСпособаРасчетаККТ: string | null;
    ТипРасчета: string | null;
    Товары: Array<Document_РасходныйКассовыйОрдер_Товары_RowType>;
    КодыМаркировки: Array<Document_РасходныйКассовыйОрдер_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Сделка_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    КассаКомпании: Catalog_КассыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ДокументПланирования: Document_ЗаявкаНаРасходДС | null | DeferredContent;
    ФР: Catalog_Оборудование | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_РасходныйКассовыйОрдер_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    ХарактеристикаНоменклатуры_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_РасходныйКассовыйОрдер_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_ИсточникиИнформации {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_Карточки {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ВидКарточки: string | null;
    Объект: string | null;
    ПолноеНаименование: string | null;
    Комментарий: string | null;
    ИспользоватьПовторно: boolean | null;
    ДатаСоздания: string | null;
    МоментИзменения: string | null;
    Номинал: string | null;
    БонуснаяПрограмма_Key: string | null;
    Объект_Type: string | null;
    Parent: Catalog_Карточки | null | DeferredContent;
    БонуснаяПрограмма: Catalog_БонусныеПрограммы | null | DeferredContent;
}
export interface Catalog_КассыККМ {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    ВалютаДенежныхСредств_Key: string | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ВалютаДенежныхСредств: Catalog_Валюты | null | DeferredContent;
}
export interface InformationRegister_ДополнительныеРеквизитыНоменклатуры {
    Period: string;
    Номенклатура_Key: string;
    ПодразделениеКомпании_Key: string;
    ДополнительныйРеквизит: string;
    ЗначениеРеквизита: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_ОтгрузкаТоваровКодовМаркировки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    ДокументОснование: string | null;
    Статус: string | null;
    ВидТоварооборота: string | null;
    Контрагент_Key: string | null;
    НомерПервичногоДокумента: string | null;
    ДатаПервичногоДокумента: string | null;
    ДатаОтгрузкиТоваров: string | null;
    ОтгрузкаНеучастнику: boolean | null;
    ДатаВыводаИзОборота: string | null;
    ПричинаВыводаИзОборота: string | null;
    ИдентификаторГосКонтракта: string | null;
    ВыводИзОборота: boolean | null;
    Организация_Key: string | null;
    Комментарий: string | null;
    Автор_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    Товары: Array<Document_ОтгрузкаТоваровКодовМаркировки_Товары_RowType>;
    КодыМаркировки: Array<Document_ОтгрузкаТоваровКодовМаркировки_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ОтгрузкаТоваровКодовМаркировки_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    СуммаНДС: string | null;
    СтавкаНДС_Key: string | null;
    Сумма: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ОтгрузкаТоваровКодовМаркировки_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_КассыКомпании {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    ВалютаДенежныхСредств_Key: string | null;
    МноговалютнаяКасса: boolean | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ВалютаДенежныхСредств: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_КатегорииЖалобКлиентов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Document_Чек {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    СкладКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ВидОплаты: string | null;
    КассаККМ_Key: string | null;
    НомерЧека: string | null;
    ДатаФР: string | null;
    НомерДокумента: string | null;
    НомерСмены: string | null;
    Карточка_Key: string | null;
    ПлатежнаяКарта_Key: string | null;
    ПолученоНал: string | null;
    ПолученоБезнал: string | null;
    ФР_Key: string | null;
    КурсВалютыУпр: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    КоличествоКНачислению: string | null;
    КоличествоКСписанию: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Товары: Array<Document_Чек_Товары_RowType>;
    Оплаты: Array<Document_Чек_Оплаты_RowType>;
    КодыМаркировки: Array<Document_Чек_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_Чек | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ПлатежнаяКарта: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
    ФР: Catalog_Оборудование | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_Чек_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    МестоРазмещения_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Набор_Key: string | null;
    СуммаСкидкиБонусами: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    МестоРазмещения: Catalog_СкладыКомпании | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    Набор: Catalog_Номенклатура | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_Чек_Оплаты {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
    ТипОплаты: Catalog_ТипыОплат | null | DeferredContent;
    ТипПлатежнойКарты: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_Чек_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_Качество {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ЯчейкиХранения {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Code: string | null;
    Owner_Key: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ДлинаЯчейки: string | null;
    ШиринаЯчейки: string | null;
    КоординатаX: string | null;
    КоординатаY: string | null;
    Уровень: string | null;
    ЦветГруппы_Base64Data: string | null;
    Недоступна: boolean | null;
    _ЛВГ_Используется: boolean | null;
    ЦветГруппы_Type: string | null;
    ЦветГруппы: string | null;
    Owner: Catalog_СкладыКомпании | null | DeferredContent;
    Parent: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Catalog_КлассификаторЕдиницИзмерения {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
}
export interface Catalog_КлассификаторСтранМира {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
    НужнаГТД: boolean | null;
    ПрефиксыШК: Array<Catalog_КлассификаторСтранМира_ПрефиксыШК_RowType>;
}
export interface Catalog_КлассификаторСтранМира_ПрефиксыШК {
    Ref_Key: string;
    LineNumber: string;
    Префикс: string | null;
}
export interface Catalog_МаркетинговыеПрограммы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    СкидкаНаценка_Key: string | null;
    СкидкаНаценкаРаботы_Key: string | null;
    Производитель_Key: string | null;
    Комментарий: string | null;
    Parent: Catalog_МаркетинговыеПрограммы | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценкаРаботы: Catalog_ТипыСкидок | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface Catalog_КлассификаторТНВЭД {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
    СырьевойТовар: boolean | null;
}
export interface InformationRegister_ОпцииВариантовКомплектации {
    ВариантКомплектации_Key: string;
    Опция: string;
    Количество: string | null;
    ЦенаЗакупки: string | null;
    ВидВключения: number | null;
    Опция_Type: string;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface Catalog_КомандыМобильногоПриложения {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ПредставлениеНаМобильномУстройстве: string | null;
    Порядок: string | null;
    Активность: boolean | null;
    Синхронизация: number | null;
}
export interface Catalog_Компьютеры {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    КассаККМ_Key: string | null;
    ФР_Key: string | null;
    Дисплей_Key: string | null;
    Авторизатор_Key: string | null;
    Весы_Key: string | null;
    Сканер_Key: string | null;
    ТСД_Key: string | null;
    Принтер_Key: string | null;
    Клавиатура_Key: string | null;
    ЛокальныйКаталог: string | null;
    Отдел_Key: string | null;
    НеВключатьОборудованиеПриВходе: number | null;
    ИмяКомпьютера: string | null;
    Пользователь_Key: string | null;
    ВестиАрхивЧеков: boolean | null;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    ФР: Catalog_Оборудование | null | DeferredContent;
    Дисплей: Catalog_Оборудование | null | DeferredContent;
    Авторизатор: Catalog_Оборудование | null | DeferredContent;
    Весы: Catalog_Оборудование | null | DeferredContent;
    Сканер: Catalog_Оборудование | null | DeferredContent;
    ТСД: Catalog_Оборудование | null | DeferredContent;
    Принтер: Catalog_Оборудование | null | DeferredContent;
    Клавиатура: Catalog_НастройкиКлавиатур | null | DeferredContent;
    Отдел: Catalog_СкладыКомпании | null | DeferredContent;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_НастройкиДоставкиСообщений {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    СпособОбмена: string | null;
    АдресЭлектроннойПочты: string | null;
    Таймаут: number | null;
    СерверSMTP: string | null;
    ПортSMTP: number | null;
    ПользовательSMTP: string | null;
    ПарольSMTP: string | null;
    СерверPOP3: string | null;
    ПортPOP3: number | null;
    ПользовательPOP3: string | null;
    ПарольPOP3: string | null;
    ПрофильMAPI: string | null;
    ПарольMAPI: string | null;
    СерверFTP: string | null;
    ПортFTP: number | null;
    ПользовательFTP: string | null;
    ПарольFTP: string | null;
    КаталогОбменаFTP: string | null;
    СерверПроксиFTP: string | null;
    ПортПроксиFTP: string | null;
    ПротоколПроксиFTP: string | null;
    ПользовательПроксиFTP: string | null;
    ПарольПроксиFTP: string | null;
    ПассивныйРежим: boolean | null;
    АрхивироватьСообщенияОбмена: boolean | null;
    ПарольАрхивации: string | null;
    ФиксироватьПриемОтправкуОбъектов: boolean | null;
    КаталогОбменов: string | null;
    ИспользоватьВременныйКаталог: boolean | null;
    СохранятьОтправленные: boolean | null;
    СохранятьПолученные: boolean | null;
    ВыполнятьТранслитерацию: boolean | null;
    ВестиСистемныйПротокол: boolean | null;
}
export interface Catalog_Контрагенты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
    ВидКонтрагента: string | null;
    ФормаСобственности: string | null;
    Сотрудник_Key: string | null;
    Филиал_Key: string | null;
    КодПоОКПО: string | null;
    КодИМНС: string | null;
    ИНН: string | null;
    КПП: string | null;
    ОсновнойБанковскийСчет_Key: string | null;
    Комментарий: string | null;
    ГрафикРаботы_Key: string | null;
    ОсвобожденОтНДС: boolean | null;
    РекламныйИсточник_Key: string | null;
    ДатаРождения: string | null;
    ДеньРождения: string | null;
    Пол: string | null;
    Автор_Key: string | null;
    ДатаРегистрации: string | null;
    СогласиеНаОбработкуПерсональныхДанных: string | null;
    СогласиеНаОбработкуПерсональныхДанныхДата: string | null;
    Фамилия: string | null;
    Имя: string | null;
    Отчество: string | null;
    ВедушийКонтрагент: string | null;
    ВидОтношений_Key: string | null;
    ОсновнойТелефон: string | null;
    Должность_Key: string | null;
    сфпПользовательДляПереключенияЗвонков_Key: string | null;
    ГоловнойКонтрагент_Key: string | null;
    GUIDСайта: string | null;
    ВыгружатьАвтомобилиИЗаказНарядыНаСайт: boolean | null;
    СогласиеНаПолучениеSMS: boolean | null;
    _ЛВГ_Регион: string | null;
    _ЛВГ_ГоловнаяКомпанияПризнак: boolean | null;
    _ЛВГ_ГоловнаяКомпания_Key: string | null;
    _ЛВГ_РазрешитьОтгрузку: boolean | null;
    ВедушийКонтрагент_Type: string | null;
    Parent: Catalog_Контрагенты | null | DeferredContent;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    Филиал: Catalog_Организации | null | DeferredContent;
    ОсновнойБанковскийСчет: Catalog_БанковскиеСчета | null | DeferredContent;
    ГрафикРаботы: Catalog_ГрафикиРаботы | null | DeferredContent;
    РекламныйИсточник: Catalog_ИсточникиИнформации | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВидОтношений: Catalog_ВидыВзаимоотношений | null | DeferredContent;
    Должность: Catalog_Должности | null | DeferredContent;
    сфпПользовательДляПереключенияЗвонков: Catalog_Пользователи | null | DeferredContent;
    ГоловнойКонтрагент: Catalog_Контрагенты | null | DeferredContent;
    _ЛВГ_ГоловнаяКомпания: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_ЗаменаВЗаказеПоставщику {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    Менеджер_Key: string | null;
    Контрагент_Key: string | null;
    Карточка_Key: string | null;
    ВидОплаты: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Замены: Array<Document_ЗаменаВЗаказеПоставщику_Замены_RowType>;
    ТоварыЗаменители: Array<Document_ЗаменаВЗаказеПоставщику_ТоварыЗаменители_RowType>;
    РаспределениеЗаказа: Array<Document_ЗаменаВЗаказеПоставщику_РаспределениеЗаказа_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_ЗаказПоставщику | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
}
export interface Document_ЗаменаВЗаказеПоставщику_Замены {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаменаВЗаказеПоставщику_ТоварыЗаменители {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаменаВЗаказеПоставщику_РаспределениеЗаказа {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ЗаказПоставщику_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЗаказПоставщику: Document_ЗаказПоставщику | null | DeferredContent;
}
export interface Catalog_КредитныеПрограммы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Банк_Key: string | null;
    Описание: string | null;
    ГодоваяСтавка: string | null;
    СсылкаНаКалькулятор: string | null;
    Банк: Catalog_Банки | null | DeferredContent;
}
export interface Document_ПриходныйКассовыйОрдер {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    АвтоЗакрытиеСделок: boolean | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ДатаФР: string | null;
    ДляПробитияНаФР: boolean | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументОснование: string | null;
    КассаККМ_Key: string | null;
    Сделка: string | null;
    КассаКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    КурсВалютыУпр: string | null;
    КурсДокумента: string | null;
    НомерДокумента: string | null;
    НомерСмены: string | null;
    НомерЧека: string | null;
    Организация_Key: string | null;
    Основание: string | null;
    ПодразделениеКомпании_Key: string | null;
    Приложение: string | null;
    ПринятоОТ: string | null;
    Проект_Key: string | null;
    РегламентированныйУчет: boolean | null;
    СтавкаНДС_Key: string | null;
    СтатьяДДС_Key: string | null;
    СуммаДокумента: string | null;
    СуммаНДС: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ФР_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументПланирования_Key: string | null;
    СкладКомпании_Key: string | null;
    ТипСпособаРасчетаККТ: string | null;
    ТипРасчета: string | null;
    Товары: Array<Document_ПриходныйКассовыйОрдер_Товары_RowType>;
    КодыМаркировки: Array<Document_ПриходныйКассовыйОрдер_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Сделка_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    КассаКомпании: Catalog_КассыКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ФР: Catalog_Оборудование | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДокументПланирования: Document_ПланПоступленияДС | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_ПриходныйКассовыйОрдер_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    ХарактеристикаНоменклатуры_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ПриходныйКассовыйОрдер_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_МаршрутыТестДрайвов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ДатаСоздания: string | null;
    Автор_Key: string | null;
    Актуальность: boolean | null;
    Комментарий: string | null;
    Карта: string | null;
    Продолжительность: number | null;
    Протяженность: number | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_Модели {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Артикул: string | null;
    НаименованиеПолное: string | null;
    Производитель_Key: string | null;
    МаскаVIN: string | null;
    Автоработы_Key: string | null;
    ВалютаУчета_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    МежсервисныйИнтервалТО: string | null;
    МежсервисныйПробегТО: string | null;
    СрокГарантии: number | null;
    КатегорияТС_Key: string | null;
    КатегорияТСКОДД: string | null;
    Опции: Array<Catalog_Модели_Опции_RowType>;
    Parent: Catalog_Модели | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
    Автоработы: Catalog_Автоработы | null | DeferredContent;
    ВалютаУчета: Catalog_Валюты | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    КатегорияТС: Catalog_КатегорииТранспортныхСредств | null | DeferredContent;
}
export interface Catalog_Модели_Опции {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Цена: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
}
export interface Catalog_НастройкиАРМОтчеты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Настройка_Base64Data: string | null;
    Настройка_Type: string | null;
    Настройка: string | null;
}
export interface Catalog_НастройкиКлавиатур {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: number | null;
    DeletionMark: boolean | null;
    Префикс: string | null;
    КоличествоКлавиш: number | null;
    КоличествоСтрок: number | null;
    КоличествоКолонок: number | null;
    ШаблонПодписей: string | null;
}
export interface Catalog_Номенклатура {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Автор_Key: string | null;
    Дата: string | null;
    НаименованиеИностранное: string | null;
    НаименованиеПолное: string | null;
    Артикул: string | null;
    ТипНоменклатуры_Key: string | null;
    ВидНоменклатуры: string | null;
    ВидПлатежа_Key: string | null;
    БазоваяЕдиницаИзмерения_Key: string | null;
    ОсновнаяЕдиницаИзмерения_Key: string | null;
    СтавкаНДС_Key: string | null;
    ВалютаУчета_Key: string | null;
    СпособРаспределенияДопРасходов: string | null;
    СтатьяДопРасходов_Key: string | null;
    ГТД_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    Комментарий: string | null;
    СрокХраненияТовара: number | null;
    ПроцентНаценки: string | null;
    Производитель_Key: string | null;
    КартинкаАвтокаталога: string | null;
    СчетУчетаНДСПоРеализации_Key: string | null;
    КратностьПоставок: string | null;
    СнятаСПроизводства: boolean | null;
    ЗапретПродажи: boolean | null;
    ЗапретЗакупки: boolean | null;
    Вес: string | null;
    Объем: string | null;
    АртикулДляПоиска: string | null;
    КодТНВЭД_Key: string | null;
    СоставНабора: Array<Catalog_Номенклатура_СоставНабора_RowType>;
    ЯчейкиХраненияУдалить: Array<Catalog_Номенклатура_ЯчейкиХраненияУдалить_RowType>;
    Parent: Catalog_Номенклатура | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ТипНоменклатуры: Catalog_ТипыНоменклатуры | null | DeferredContent;
    ВидПлатежа: Catalog_ВидыПлатежей | null | DeferredContent;
    БазоваяЕдиницаИзмерения: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
    ОсновнаяЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ВалютаУчета: Catalog_Валюты | null | DeferredContent;
    СтатьяДопРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    СтранаПроисхождения: Catalog_КлассификаторСтранМира | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
    КодТНВЭД: Catalog_КлассификаторТНВЭД | null | DeferredContent;
}
export interface Catalog_Номенклатура_СоставНабора {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_ТипСвязи: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Catalog_Номенклатура_ЯчейкиХраненияУдалить {
    Ref_Key: string;
    LineNumber: string;
    СкладКомпании_Key: string | null;
    ЯчейкаХранения_Key: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ЯчейкаХранения: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Catalog_НастройкиФункциональнойПанели {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ВысотаКнопок: number | null;
    РасстояниеМеждуКнопками: number | null;
    ОтображатьВВидеВкладок: boolean | null;
    АРМПоУмолчанию: string | null;
    ГлубинаПросмотраНапоминаний: number | null;
    ГлубинаПросмотраПросроченныхНапоминаний: number | null;
    ДоступныеКнопки: Array<Catalog_НастройкиФункциональнойПанели_ДоступныеКнопки_RowType>;
    ДоступнаяИнформация: Array<Catalog_НастройкиФункциональнойПанели_ДоступнаяИнформация_RowType>;
}
export interface Catalog_НастройкиФункциональнойПанели_ДоступныеКнопки {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Шрифт_Base64Data: string | null;
    Цвет_Base64Data: string | null;
    Картинка_Base64Data: string | null;
    Выбран: boolean | null;
    Представление: string | null;
    Шрифт_Type: string | null;
    Цвет_Type: string | null;
    Картинка_Type: string | null;
    Шрифт: string | null;
    Цвет: string | null;
    Картинка: string | null;
}
export interface Catalog_НастройкиФункциональнойПанели_ДоступнаяИнформация {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Выбран: boolean | null;
    Представление: string | null;
}
export interface Catalog_Нормочасы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Валюта_Key: string | null;
    Цена: string | null;
    Валюта: Catalog_Валюты | null | DeferredContent;
}
export interface InformationRegister_атСловари {
    Тип: string;
    Код: string;
    ВладелецТип: string;
    ВладелецКод: string;
    Значение: string | null;
    ВерсияДанных: string | null;
    ВерсияОбъектаАльфаАвто: string | null;
    ВерсияУстарела: boolean | null;
    ОбъектУдален: boolean | null;
    ЭтоСсылка: boolean | null;
    ДополнительныеПараметры_Base64Data: string | null;
    ДанныеОбъекта_Base64Data: string | null;
    Наименование: string | null;
    РодительКод: string | null;
    УдалитьВладелецКод: string | null;
    УдалитьВладелецТип: string | null;
    Значение_Type: string | null;
    ДополнительныеПараметры_Type: string | null;
    ДанныеОбъекта_Type: string | null;
    ДополнительныеПараметры: string | null;
    ДанныеОбъекта: string | null;
}
export interface Catalog_Оборудование {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ИдентификаторОборудования: string | null;
    КлассОборудования: string | null;
    МодельОборудования: string | null;
    Компьютер_Key: string | null;
    ГруппаТоваровОборудования_Key: string | null;
    ОсновнойОтдел_Key: string | null;
    Таймаут: number | null;
    МоментПоследнейЗагрузки: string | null;
    БазаДанных: string | null;
    Компьютер: Catalog_Компьютеры | null | DeferredContent;
    ГруппаТоваровОборудования: Catalog_ГруппыТоваровОборудования | null | DeferredContent;
    ОсновнойОтдел: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Catalog_ОписаниеПоследовательностейСобытий {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ВидСобытия: string | null;
    Последнее: boolean | null;
    МожетПовторяться: boolean | null;
    МожетБытьПервым: boolean | null;
    ОчередныеСобытия: Array<Catalog_ОписаниеПоследовательностейСобытий_ОчередныеСобытия_RowType>;
}
export interface Catalog_ОписаниеПоследовательностейСобытий_ОчередныеСобытия {
    Ref_Key: string;
    LineNumber: string;
    ВидСобытия: string | null;
    ПриНаличии: string | null;
    ПриОтсутствии: string | null;
    ПланируетсяПриНаличии: boolean | null;
}
export interface Catalog_Опции {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
    Артикул: string | null;
    СтавкаНДС_Key: string | null;
    Комментарий: string | null;
    ПризнакНабора: boolean | null;
    ПризнакКомплекта: boolean | null;
    ВалютаУчета_Key: string | null;
    СоставНабора: Array<Catalog_Опции_СоставНабора_RowType>;
    Parent: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ВалютаУчета: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_Опции_СоставНабора {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
}
export interface Catalog_Организации {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    НаименованиеПолное: string | null;
    ФормаСобственности: string | null;
    ДатаРегистрации: string | null;
    ГНИОрганизации: string | null;
    ИНН: string | null;
    КПП: string | null;
    КодПоКОПФ: string | null;
    КодПоКФС: string | null;
    КодПоОКВЭД: string | null;
    КодПоОКДП: string | null;
    КодПоОКОНХ: string | null;
    КодПоОКПО: string | null;
    КодИМНС: string | null;
    ОГРН: string | null;
    Префикс: string | null;
    ОсновнойБанковскийСчет_Key: string | null;
    ОсвобожденОтНДС: boolean | null;
    СистемаНалогообложения: string | null;
    ОбъектНалогообложения: string | null;
    ВидНалога: string | null;
    КодОператора: string | null;
    ОсновнойБанковскийСчет: Catalog_БанковскиеСчета | null | DeferredContent;
}
export interface Catalog_ПрайсЛист {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Номенклатура_Key: string | null;
    Owner: Catalog_ВидыПрайсЛистов | null | DeferredContent;
    Parent: Catalog_ПрайсЛист | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface Catalog_Подписи {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Подпись: string | null;
    Пользователь_Key: string | null;
    УчетнаяЗаписьЭлектроннойПочты_Key: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    УчетнаяЗаписьЭлектроннойПочты: Catalog_УчетныеЗаписиЭлектроннойПочты | null | DeferredContent;
}
export interface Catalog_ПодразделенияКомпании {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    Организация_Key: string | null;
    Префикс: string | null;
    КПП: string | null;
    ГрафикРаботы_Key: string | null;
    УстановкаЦенДокументамиПоступления: boolean | null;
    ФормироватьЗакупочнуюЦену: boolean | null;
    ФормироватьНормативнуюЦену: boolean | null;
    ПереоценкаРозницаПоПриходу: boolean | null;
    ПереоценкаРозницаПоРасходу: boolean | null;
    Балансовое: boolean | null;
    Валюта_Key: string | null;
    ОсновнойБанковскийСчет_Key: string | null;
    ОтветственныйЗаТД_Key: string | null;
    ВидНалога: string | null;
    ОсвобожденОтНДС: boolean | null;
    _ЛВГ_Регион: string | null;
    Parent: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ГрафикРаботы: Catalog_ГрафикиРаботы | null | DeferredContent;
    Валюта: Catalog_Валюты | null | DeferredContent;
    ОсновнойБанковскийСчет: Catalog_БанковскиеСчета | null | DeferredContent;
    ОтветственныйЗаТД: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ЛогОбменаСМобильнымУстройством {
    Period: string;
    Узел_Key: string;
    Ответ: boolean;
    guid: string;
    Текст: string | null;
    Команда: string | null;
}
export interface Catalog_Пользователи {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Сотрудник_Key: string | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    ШаблонПрав_Key: string | null;
    РежимИспользованияОборудования: number | null;
    ЯвляетсяШаблоном: boolean | null;
    ГрафикРаботы_Key: string | null;
    ПарольККМ: number | null;
    НастройкаФункциональнойПанели_Key: string | null;
    сфпТекущийВнутреннийНомер: string | null;
    ЛогинНаМобильномУстройстве: string | null;
    ПарольНаМобильномУстройстве: string | null;
    _ЛВГ_Регион: string | null;
    ИНН: string | null;
    НастройкиАРМОтчеты: Array<Catalog_Пользователи_НастройкиАРМОтчеты_RowType>;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ШаблонПрав: Catalog_Пользователи | null | DeferredContent;
    ГрафикРаботы: Catalog_ГрафикиРаботы | null | DeferredContent;
    НастройкаФункциональнойПанели: Catalog_НастройкиФункциональнойПанели | null | DeferredContent;
}
export interface Catalog_Пользователи_НастройкиАРМОтчеты {
    Ref_Key: string;
    LineNumber: string;
    Настройка_Key: string | null;
    Основная: boolean | null;
    Настройка: Catalog_НастройкиАРМОтчеты | null | DeferredContent;
}
export interface Catalog_ПравилаМиграцииИДоступа {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ВариантНастройки: string | null;
    МиграцияТолькоПроведенных: boolean | null;
    ПодразделенияИнформационныхБаз: Array<Catalog_ПравилаМиграцииИДоступа_ПодразделенияИнформационныхБаз_RowType>;
}
export interface Catalog_ПравилаМиграцииИДоступа_ПодразделенияИнформационныхБаз {
    Ref_Key: string;
    LineNumber: string;
    Подразделение_Key: string | null;
    ИнформационнаяБаза_Key: string | null;
    ЗапретитьПросмотр: boolean | null;
    ЗапретитьИзменение: boolean | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ИнформационнаяБаза: Catalog_СтруктураИнформационныхБаз | null | DeferredContent;
}
export interface Document_СнятиеРезервовАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_СнятиеРезервовАвтомобилей_Автомобили_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДокументОснование: Document_РезервированиеАвтомобилей | null | DeferredContent;
}
export interface Document_СнятиеРезервовАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Catalog_ПрайсЛистыКонтрагентов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
    Производитель_Key: string | null;
    Валюта_Key: string | null;
    ФайлИсточникДанных: boolean | null;
    СтрокаПодключения: string | null;
    Разделитель: string | null;
    ИмяТаблицы: string | null;
    СтрокаНачалоУдалить: string | null;
    СтрокаКонецУдалить: string | null;
    КодоваяСтраница: string | null;
    ИмяПоляЗаменяемого: string | null;
    ИмяПоляЗаменителя: string | null;
    НоменклатурнаяГруппа_Key: string | null;
    ТипЦен_Key: string | null;
    ОтветственноеПодразделение_Key: string | null;
    СрокАктуальностиПредложений: string | null;
    СрокПоставкиМинимальный: string | null;
    СрокПоставкиМаксимальный: string | null;
    КоэффициентПересчетаВеса: string | null;
    ВидПрайсЛиста: string | null;
    БазовыйПрайсЛист_Key: string | null;
    ХранитьДанныеЛокально: boolean | null;
    НеФорматироватьКлючевыеПоля: boolean | null;
    ЦенаВключаетНДС: boolean | null;
    СтавкаНДС_Key: string | null;
    _ЛВГ_НазваниеССайта: string | null;
    _ЛВГ_РегионПрайса: string | null;
    СтруктураФайлаПрайсЛиста: Array<Catalog_ПрайсЛистыКонтрагентов_СтруктураФайлаПрайсЛиста_RowType>;
    ЗаголовкиКолонокВПрайсЛисте: Array<Catalog_ПрайсЛистыКонтрагентов_ЗаголовкиКолонокВПрайсЛисте_RowType>;
    СтруктураСтраницПрайсЛиста: Array<Catalog_ПрайсЛистыКонтрагентов_СтруктураСтраницПрайсЛиста_RowType>;
    Owner: Catalog_Контрагенты | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
    Валюта: Catalog_Валюты | null | DeferredContent;
    НоменклатурнаяГруппа: Catalog_Номенклатура | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ОтветственноеПодразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    БазовыйПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Catalog_ПрайсЛистыКонтрагентов_СтруктураФайлаПрайсЛиста {
    Ref_Key: string;
    LineNumber: string;
    ИмяРеквизитаПрайсЛиста: string | null;
    ИмяПоляФайла: string | null;
    Ключевое: boolean | null;
}
export interface Catalog_ПрайсЛистыКонтрагентов_ЗаголовкиКолонокВПрайсЛисте {
    Ref_Key: string;
    LineNumber: string;
    ИмяКолонки: string | null;
    ПредставлениеКолонки: string | null;
}
export interface Catalog_ПрайсЛистыКонтрагентов_СтруктураСтраницПрайсЛиста {
    Ref_Key: string;
    LineNumber: string;
    ИмяЛиста: string | null;
    Использовать: boolean | null;
    СтрокаЗаголовковКолонок: string | null;
    СтрокаНачало: string | null;
    СтрокаКонец: string | null;
    ОбразецДанных_Base64Data: string | null;
    ОбразецДанных_Type: string | null;
    ОбразецДанных: string | null;
}
export interface Catalog_ПредметыОбращения {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ПричиныОбращений {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ПричинаОбращения: string | null;
    Артикул: string | null;
    Комментарий: string | null;
    Parent: Catalog_ПричиныОбращений | null | DeferredContent;
}
export interface Document_СчетНаОплату {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    ТипЦенРабот_Key: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    Карточка_Key: string | null;
    РасчетныйСчетОрганизации_Key: string | null;
    КурсВалютыУпр: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    Проект_Key: string | null;
    СкидкаНаценкаРаботы_Key: string | null;
    ЗначениеСкидкиНаценкиРабот: string | null;
    СуммаСкидкиНаценкиРабот: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ДействителенДо: string | null;
    Товары: Array<Document_СчетНаОплату_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    РасчетныйСчетОрганизации: Catalog_БанковскиеСчета | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкидкаНаценкаРаботы: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_СчетНаОплату_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СуммаСкидки: string | null;
    ПроцентСкидки: string | null;
    Комментарий: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Поставщик: string | null;
    СрокПоставкиВСтроке: string | null;
    КлючСтрокиПоставщика: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения_Type: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Catalog_ПричиныОтказаОтОбслуживания {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Комментарий: string | null;
}
export interface Catalog_ПричиныУпущенногоСпроса {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ПрограммыСтрахования {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    АгентскаяУслуга_Key: string | null;
    СтраховаяКомпания_Key: string | null;
    ВидСтрахования: string | null;
    Описание: string | null;
    Вознаграждение: string | null;
    Актуальность: boolean | null;
    АгентскаяУслуга: Catalog_Номенклатура | null | DeferredContent;
    СтраховаяКомпания: Catalog_Контрагенты | null | DeferredContent;
}
export interface Catalog_Проекты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Parent: Catalog_Проекты | null | DeferredContent;
}
export interface Catalog_Производители {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    СтранаПроисхождения_Key: string | null;
    АртикулыОбязательны: boolean | null;
    НаименованияУникальны: boolean | null;
    Синонимы: Array<Catalog_Производители_Синонимы_RowType>;
    ДонорыАртикулов: Array<Catalog_Производители_ДонорыАртикулов_RowType>;
    Parent: Catalog_Производители | null | DeferredContent;
    СтранаПроисхождения: Catalog_КлассификаторСтранМира | null | DeferredContent;
}
export interface Catalog_Производители_Синонимы {
    Ref_Key: string;
    LineNumber: string;
    Синоним: string | null;
    Ошибка: boolean | null;
}
export interface Catalog_Производители_ДонорыАртикулов {
    Ref_Key: string;
    LineNumber: string;
    Производитель_Key: string | null;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface Catalog_ПрочиеАктивы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ТипНоменклатуры_Key: string | null;
    Номенклатура_Key: string | null;
    ВидПрочегоАктива: string | null;
    ИнвентарныйНомер: string | null;
    СерийныйНомер: string | null;
    ПервоначальнаяСтоимость: string | null;
    ДатаВводаВЭксплуатацию: string | null;
    ДатаВыбытия: string | null;
    СрокПолезногоИспользования: string | null;
    КоэффициентУскорения: string | null;
    РесурсВыработки: string | null;
    ЕдиницаВыработки: string | null;
    ОсновнойТипЭксплуатации_Key: string | null;
    Комментарий: string | null;
    Parent: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипНоменклатуры: Catalog_ТипыНоменклатуры | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ОсновнойТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    ЗакрыватьНераспределенныеЗаказыПокупателей: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование_Key: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ЗакрытиеЗаказовПоПодразделению: string | null;
    ЗакрытиеЗаказовПоОрганизации: boolean | null;
    _ЛВГ_ВидПриемки: string | null;
    Товары: Array<Document__ЛВГ_КорректировкаЗаявкиНаПоступние_Товары_RowType>;
    РаспределениеТовара: Array<Document__ЛВГ_КорректировкаЗаявкиНаПоступние_РаспределениеТовара_RowType>;
    ТюменскийТовар: Array<Document__ЛВГ_КорректировкаЗаявкиНаПоступние_ТюменскийТовар_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ДокументОснование: Document__ЛВГ_ЗаявкаНаПоступление | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    СпособРаспределения: number | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    КоличествоТюмени: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние_РаспределениеТовара {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    _ЛВГ_Склад_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЗаказПоставщика: Document_ЗаказПоставщику | null | DeferredContent;
    _ЛВГ_Склад: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние_ТюменскийТовар {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Catalog_РазделыАнкеты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner_Key: string | null;
    DeletionMark: boolean | null;
    Комментарий: string | null;
    Owner: Catalog_ТиповыеАнкеты | null | DeferredContent;
}
export interface Catalog_Районы {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    Parent: Catalog_Районы | null | DeferredContent;
}
export interface InformationRegister__ЛВГ_КомпанииКонтрагентов {
    Контрагент_Key: string;
    ГоловнаяКомпания_Key: string;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ГоловнаяКомпания: Catalog_Контрагенты | null | DeferredContent;
}
export interface InformationRegister_ШаблоныЗаказНарядов {
    Наименование: string;
    ЗаказНаряд_Key: string;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Catalog_РассылкиОтчетов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Автор_Key: string | null;
    Подготовлена: boolean | null;
    Личная: boolean | null;
    Персонализирована: boolean | null;
    ВыполнятьПоРасписанию: boolean | null;
    ПериодичностьРасписания: string | null;
    РегламентноеЗадание: string | null;
    ИспользоватьПапку: boolean | null;
    ИспользоватьСетевойКаталог: boolean | null;
    СетевойКаталогWindows: string | null;
    СетевойКаталогLinux: string | null;
    ИспользоватьFTPРесурс: boolean | null;
    FTPСервер: string | null;
    FTPКаталог: string | null;
    FTPПорт: string | null;
    FTPЛогин: string | null;
    FTPПароль: string | null;
    FTPПассивноеСоединение: boolean | null;
    ИспользоватьЭлектроннуюПочту: boolean | null;
    ТолькоУведомить: boolean | null;
    УчетнаяЗапись_Key: string | null;
    ПисьмоВФорматеHTML: boolean | null;
    ТекстПисьмаВФорматеHTML: string | null;
    КартинкиПисьмаВФорматеHTML_Base64Data: string | null;
    ТекстПисьма: string | null;
    ТемаПисьма: string | null;
    ТипПолучателейРассылки: string | null;
    ВидПочтовогоАдресаПолучателей_Key: string | null;
    СкрытыеКопии: boolean | null;
    АдресОтвета: string | null;
    Архивировать: boolean | null;
    ИмяАрхива: string | null;
    ПарольАрхива: string | null;
    Пользователь: string | null;
    Отчеты: Array<Catalog_РассылкиОтчетов_Отчеты_RowType>;
    ФорматыОтчетов: Array<Catalog_РассылкиОтчетов_ФорматыОтчетов_RowType>;
    Получатели: Array<Catalog_РассылкиОтчетов_Получатели_RowType>;
    КартинкиПисьмаВФорматеHTML_Type: string | null;
    КартинкиПисьмаВФорматеHTML: string | null;
    Parent: Catalog_РассылкиОтчетов | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    УчетнаяЗапись: Catalog_УчетныеЗаписиЭлектроннойПочты | null | DeferredContent;
    ВидПочтовогоАдресаПолучателей: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Catalog_РассылкиОтчетов_Отчеты {
    Ref_Key: string;
    LineNumber: string;
    Отчет_Key: string | null;
    ОтправлятьЕслиПустой: boolean | null;
    Настройки_Base64Data: string | null;
    Представление: string | null;
    ИмяОтчета: string | null;
    ВариантЗагрузкиПериода: string | null;
    ПолеОтбора: string | null;
    Настройки_Type: string | null;
    Настройки: string | null;
    Отчет: Catalog_ВариантыОтчетов | null | DeferredContent;
}
export interface Catalog_РассылкиОтчетов_ФорматыОтчетов {
    Ref_Key: string;
    LineNumber: string;
    Отчет_Key: string | null;
    Формат: string | null;
    Отчет: Catalog_ВариантыОтчетов | null | DeferredContent;
}
export interface Catalog_РассылкиОтчетов_Получатели {
    Ref_Key: string;
    LineNumber: string;
    Получатель: string | null;
    Исключен: boolean | null;
    Получатель_Type: string | null;
}
export interface InformationRegister_РегистрацияВремениРабот {
    Period: string;
    Сотрудник_Key: string;
    ВидОтметки_Key: string;
    ЗаказНаряд_Key: string;
    КонецРаботы: string | null;
    Продолжительность: string | null;
    ПакетРабот: string | null;
    РабочееМесто_Key: string | null;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    ВидОтметки: Catalog_ВидыОтметокВремени | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    РабочееМесто: Catalog_Цеха | null | DeferredContent;
}
export interface InformationRegister_ГраницыАвтомобилиОрдерныйСклад {
    СкладКомпании_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Catalog_РезультатКонтакта {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Комментарий: string | null;
    Parent: Catalog_РезультатКонтакта | null | DeferredContent;
}
export interface Catalog_СегментыКлиентов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Комментарий: string | null;
}
export interface Catalog_СервисныеКампании {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Артикул: string | null;
    Комментарий: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    ВидРемонта_Key: string | null;
    Работы: Array<Catalog_СервисныеКампании_Работы_RowType>;
    ДиапазоныVIN: Array<Catalog_СервисныеКампании_ДиапазоныVIN_RowType>;
    Parent: Catalog_СервисныеКампании | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
}
export interface Catalog_СервисныеКампании_Работы {
    Ref_Key: string;
    LineNumber: string;
    Авторабота: string | null;
    Количество: string | null;
    Авторабота_Type: string | null;
}
export interface Catalog_СервисныеКампании_ДиапазоныVIN {
    Ref_Key: string;
    LineNumber: string;
    НачальноеЗначение: string | null;
    КонечноеЗначение: string | null;
}
export interface Catalog_СкладыКомпании {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    МОЛ_Key: string | null;
    Комментарий: string | null;
    Розничный: boolean | null;
    ТипЦенРозничнойТорговли_Key: string | null;
    СтратегияСписанияПартийТоваровПоДатам: string | null;
    ГрафикРаботы_Key: string | null;
    ВидСклада: string | null;
    ДлинаСклада: string | null;
    ШиринаСклада: string | null;
    ЧислоУровней: string | null;
    ЕдиницаРазмерности_Key: string | null;
    УчетЕдиницИзмерения: string | null;
    ДлинаЯчейкиПоУмолчанию: string | null;
    ШиринаЯчейкиПоУмолчанию: string | null;
    ВыходX: string | null;
    ВыходY: string | null;
    ВыходУровень: string | null;
    ВходY: string | null;
    ВходX: string | null;
    ВходУровень: string | null;
    КартаСклада_Base64Data: string | null;
    НомерОтделаДляККМ: number | null;
    _ЛВГ_ТранзитныйСклад: boolean | null;
    КартаСклада_Type: string | null;
    КартаСклада: string | null;
    Parent: Catalog_СкладыКомпании | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    ТипЦенРозничнойТорговли: Catalog_ТипыЦен | null | DeferredContent;
    ГрафикРаботы: Catalog_ГрафикиРаботы | null | DeferredContent;
    ЕдиницаРазмерности: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
}
export interface Catalog_Смены {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Интервалы: Array<Catalog_Смены_Интервалы_RowType>;
}
export interface Catalog_Смены_Интервалы {
    Ref_Key: string;
    LineNumber: string;
    НачалоРабочегоВремени: string | null;
    КонецРабочегоВремени: string | null;
    ВидИнтервала_Key: string | null;
    Продолжительность: string | null;
    ВидИнтервала: Catalog_ВидыИнтервалов | null | DeferredContent;
}
export interface InformationRegister__ЕТС_СопоставлениеНоменклатуры {
    Номенклатура_Key: string;
    Артикул: string;
    IDИсточник: string | null;
    IDПриемник: string | null;
    СопоставленГУИД: boolean | null;
    СопоставленАртикул: boolean | null;
    АртикулПриемник: string | null;
    НаименованиеПриемник: string | null;
    ЭтоГруппа: boolean | null;
    ДублиПриемник: number | null;
    КодПриемник: string | null;
    ДублиИсточник: number | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface InformationRegister_АдресныйКлассификатор {
    Код: string;
    КодРегионаВКоде: number;
    Наименование: string | null;
    Сокращение: string | null;
    Индекс: string | null;
    АльтернативныеНазвания: string | null;
    ТипАдресногоЭлемента: number | null;
    КодРайонаВКоде: number | null;
    КодГородаВКоде: number | null;
    КодНаселенногоПунктаВКоде: number | null;
    КодУлицыВКоде: number | null;
}
export interface Catalog_Сотрудники {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Должность_Key: string | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    ДатаПриема: string | null;
    ДатаУвольнения: string | null;
    ФлагУволен: boolean | null;
    ДатаРождения: string | null;
    ДеньРождения: string | null;
    ГрафикРаботы_Key: string | null;
    Исполнитель: boolean | null;
    Цех_Key: string | null;
    ТабельныйНомер: string | null;
    Псевдоним: string | null;
    Parent: Catalog_Сотрудники | null | DeferredContent;
    Должность: Catalog_Должности | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ГрафикРаботы: Catalog_ГрафикиРаботы | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
}
export interface Catalog_СтавкиНДС {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    DeletionMark: boolean | null;
    Ставка: string | null;
    НомерНалоговойГруппыФР: number | null;
}
export interface Document_ИзменениеЦенАвторабот {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВидРемонта_Key: string | null;
    Цех_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    ДатаНачалаДействия: string | null;
    ТипЦен_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автоработы: Array<Document_ИзменениеЦенАвторабот_Автоработы_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
}
export interface Document_ИзменениеЦенАвторабот_Автоработы {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    Модель_Key: string | null;
    Нормочас_Key: string | null;
    Цена: string | null;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    Нормочас: Catalog_Нормочасы | null | DeferredContent;
}
export interface Catalog_СтанцииМетро {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ЦветФона: string | null;
    КодВМакете: string | null;
    Комментарий: string | null;
    Parent: Catalog_СтанцииМетро | null | DeferredContent;
}
export interface Catalog_СтатусыАвтомобилей {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Parent: Catalog_СтатусыАвтомобилей | null | DeferredContent;
}
export interface Document_Событие {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    CRM_CLONДатаВремяЗвонка: string | null;
    CRM_CLONНомерА: string | null;
    CRM_CLONНомерБ: string | null;
    CRM_GUIDЗвонка: string | null;
    GUIDСесииSMSСообщения: string | null;
    Mob_EMail: string | null;
    SMSНомерОтправителя: string | null;
    SMSОборудование_Key: string | null;
    Автомобиль_Key: string | null;
    Автор_Key: string | null;
    АвторВыдачиАвтомобиля_Key: string | null;
    АвторПроверкиАвтомобиля_Key: string | null;
    АвторПроверкиДокументов_Key: string | null;
    АвторПроверкиОплаты_Key: string | null;
    ВидСледующегоСобытия: string | null;
    ВидСобытия: string | null;
    ВидТелефона_Key: string | null;
    ВнутреннийНомер: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    ДатаПроверкиАвтомобиля: string | null;
    ДатаПроверкиДокументов: string | null;
    ДатаПроверкиОплаты: string | null;
    ДатаСледующегоСобытия: string | null;
    ДатаФактическогоЗавершения: string | null;
    ДокументОснование: string | null;
    ЗаказНаАвтомобиль_Key: string | null;
    ИсточникИнформации_Key: string | null;
    КодГорода: string | null;
    КодРегиона: string | null;
    Комментарий: string | null;
    КонтактнаяИнформация: string | null;
    КонтактноеЛицо_Key: string | null;
    Контрагент: string | null;
    Менеджер_Key: string | null;
    МестоВыдачиАвтомобиля: string | null;
    НомерОтправителя: string | null;
    НомерТелефона: string | null;
    Организация_Key: string | null;
    ОригинальныйТелефонныйНомер: string | null;
    Отзыв: string | null;
    ПланируемаяДатаВыдачиАвтомобиля: string | null;
    ПланируемоеВремяВыдачиАвтомобиля: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПредставлениеТелефона: string | null;
    Примечание: string | null;
    Приоритет: string | null;
    ПричинаОтмены_Key: string | null;
    Продолжительность: string | null;
    Проект_Key: string | null;
    Прочитано: boolean | null;
    Результат: string | null;
    Решение: string | null;
    Содержание: string | null;
    Состояние: string | null;
    СтатусSMS: string | null;
    сфпИдентификаторЗвонка: string | null;
    Тема: string | null;
    ТипСообщения: string | null;
    ФактическаяДатаВыдачиАвтомобиля: string | null;
    ФорматТекста: string | null;
    ХозОперация_Key: string | null;
    Пользователи: Array<Document_Событие_Пользователи_RowType>;
    СторонниеЛица: Array<Document_Событие_СторонниеЛица_RowType>;
    Товары: Array<Document_Событие_Товары_RowType>;
    Автомобили: Array<Document_Событие_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    SMSОборудование: Catalog_Оборудование | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    АвторВыдачиАвтомобиля: Catalog_Пользователи | null | DeferredContent;
    АвторПроверкиАвтомобиля: Catalog_Пользователи | null | DeferredContent;
    АвторПроверкиДокументов: Catalog_Пользователи | null | DeferredContent;
    АвторПроверкиОплаты: Catalog_Пользователи | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
    ЗаказНаАвтомобиль: Document_ЗаказНаАвтомобиль | null | DeferredContent;
    ИсточникИнформации: Catalog_ИсточникиИнформации | null | DeferredContent;
    КонтактноеЛицо: Catalog_Контрагенты | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПричинаОтмены: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_Событие_Пользователи {
    Ref_Key: string;
    LineNumber: string;
    Пользователь_Key: string | null;
    Ответственный: boolean | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_Событие_СторонниеЛица {
    Ref_Key: string;
    LineNumber: string;
    Контрагент: string | null;
    КонтактноеЛицо_Key: string | null;
    КонтактнаяИнформация: string | null;
    ТипКонтактнойИнформации: string | null;
    ВладелецКИ: string | null;
    Статус: string | null;
    ДатаПолучения: string | null;
    ДатаСобытия: string | null;
    GUID: string | null;
    ОписаниеОшибки: string | null;
    Контрагент_Type: string | null;
    ВладелецКИ_Type: string | null;
    КонтактноеЛицо: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_Событие_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_Событие_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль: string | null;
    Количество: string | null;
    Автомобиль_Type: string | null;
}
export interface Catalog_СтатусыРабочегоЛиста {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ВероятностьПродажи: string | null;
    ИспользоватьВРабочемЛисте: boolean | null;
    ИспользоватьВРабочемЛистеОтделаСтрахования: boolean | null;
    ИспользоватьВРабочемЛистеКредитногоОтдела: boolean | null;
    ПорядокВОтчете: string | null;
    Комментарий: string | null;
    Цвет_Base64Data: string | null;
    ШаблоныСобытий: Array<Catalog_СтатусыРабочегоЛиста_ШаблоныСобытий_RowType>;
    Цвет_Type: string | null;
    Цвет: string | null;
}
export interface Catalog_СтатусыРабочегоЛиста_ШаблоныСобытий {
    Ref_Key: string;
    LineNumber: string;
    ШаблонСобытия: string | null;
    Сдвиг: number | null;
}
export interface Catalog_СтатьиДДС {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ВидДвижения: string | null;
    КоррСчет_Key: string | null;
    Parent: Catalog_СтатьиДДС | null | DeferredContent;
}
export interface Document_ОтчетКомиссионера {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    РегламентированныйУчет: boolean | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    СуммаВознаграждения: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ОтчетКомиссионера_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ОтчетКомиссионера_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Вознаграждение: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    ДокументПередачи_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Catalog_СтатьиДоходовИРасходов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ВидДоходаИРасхода: string | null;
    КоррСчет_Key: string | null;
    СтатьяРаспределения_Key: string | null;
    ВидСтатьи: string | null;
    СтатьиРаспределения: Array<Catalog_СтатьиДоходовИРасходов_СтатьиРаспределения_RowType>;
    Parent: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяРаспределения: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Catalog_СтатьиДоходовИРасходов_СтатьиРаспределения {
    Ref_Key: string;
    LineNumber: string;
    СтатьяРаспределения_Key: string | null;
    СтатьяРаспределения: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Catalog_СтруктураИнформационныхБаз {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    Префикс: string | null;
    НастройкаДоставкиПоУмолчанию_Key: string | null;
    РежимПроведенияПоПартиям: string | null;
    Подразделения: Array<Catalog_СтруктураИнформационныхБаз_Подразделения_RowType>;
    Parent: Catalog_СтруктураИнформационныхБаз | null | DeferredContent;
    НастройкаДоставкиПоУмолчанию: Catalog_НастройкиДоставкиСообщений | null | DeferredContent;
}
export interface Catalog_СтруктураИнформационныхБаз_Подразделения {
    Ref_Key: string;
    LineNumber: string;
    Подразделение_Key: string | null;
    ВключаяДочерние: boolean | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Catalog_сфпТелефонныеКниги {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Идентификатор: string | null;
    МассивКниги_Base64Data: string | null;
    УчаствуетВРегламентномЗадании: boolean | null;
    ИдентификаторАТС: string | null;
    ВидыТелефонов: Array<Catalog_сфпТелефонныеКниги_ВидыТелефонов_RowType>;
    МассивКниги_Type: string | null;
    МассивКниги: string | null;
}
export interface Catalog_сфпТелефонныеКниги_ВидыТелефонов {
    Ref_Key: string;
    LineNumber: string;
    Вид: string | null;
    Идентификатор: string | null;
    Наименование: string | null;
    Псевдоним: string | null;
    Тип: number | null;
    Пометка: boolean | null;
    Вид_Type: string | null;
}
export interface Document_КорректировкаРеализацииАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Сделка_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СкладКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Карточка_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    Проект_Key: string | null;
    ВидОплаты: string | null;
    СуммаДокумента: string | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Автомобили: Array<Document_КорректировкаРеализацииАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Сделка: Document_РеализацияАвтомобилей | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_КорректировкаРеализацииАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПоДокументуРеализации: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    VIN: string | null;
    СуммаРазница: string | null;
    СуммаНДСРазница: string | null;
    СуммаВсегоРазница: string | null;
    ИзДокументаОснования: boolean | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаНДСДоКорректировки: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоРазница: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоДокументуРеализации: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ЗаявкаНаРасходДС {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументОснование: string | null;
    СтруктурнаяЕдиница: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    КурсДокумента: string | null;
    Назначение: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    СпособПоследнегоЗаполнения: number | null;
    СтатьяДДС_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Платежи: Array<Document_ЗаявкаНаРасходДС_Платежи_RowType>;
    ДокументОснование_Type: string | null;
    СтруктурнаяЕдиница_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ЗаявкаНаРасходДС_Платежи {
    Ref_Key: string;
    LineNumber: string;
    ДатаПлатежа: string | null;
    СтатьяРасходов_Key: string | null;
    Описание: string | null;
    Сумма: string | null;
    СтатьяРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Catalog_СценарииПланирования {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Периодичность: string | null;
    Комментарий: string | null;
    Parent: Catalog_СценарииПланирования | null | DeferredContent;
}
export interface InformationRegister_СведенияОСобытияхDMSBB {
    Страна: string;
    Регион: string;
    Дилер: string;
    Служба: string;
    Подписчик: string;
    Событие: string;
}
export interface Catalog_ТиповыеАнкеты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    МакетАнкеты_Base64Data: string | null;
    НаименованиеАнкеты: string | null;
    Вступление: string | null;
    ВопросыАнкеты: Array<Catalog_ТиповыеАнкеты_ВопросыАнкеты_RowType>;
    СписокЗначенийУсловия: Array<Catalog_ТиповыеАнкеты_СписокЗначенийУсловия_RowType>;
    МакетАнкеты_Type: string | null;
    МакетАнкеты: string | null;
    Parent: Catalog_ТиповыеАнкеты | null | DeferredContent;
}
export interface Catalog_ТиповыеАнкеты_ВопросыАнкеты {
    Ref_Key: string;
    LineNumber: string;
    Вопрос_Key: string | null;
    Раздел_Key: string | null;
    Обязательный: string | null;
    ВопросУсловия_Key: string | null;
    ОтветУсловия: string | null;
    УсловиеОтвета: string | null;
    ВесВопроса: string | null;
    СекундОтвета: string | null;
    ОтветУсловия_Type: string | null;
    Раздел: Catalog_РазделыАнкеты | null | DeferredContent;
}
export interface Catalog_ТиповыеАнкеты_СписокЗначенийУсловия {
    Ref_Key: string;
    LineNumber: string;
    ВопросВладелец_Key: string | null;
    ЗначениеСписка: string | null;
    ЗначениеСписка_Type: string | null;
}
export interface Catalog_ТипыДвигателей {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ОбъемДвигателя: string | null;
    Parent: Catalog_ТипыДвигателей | null | DeferredContent;
}
export interface Catalog_ТипыЗаказов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Parent: Catalog_ТипыЗаказов | null | DeferredContent;
}
export interface Catalog_ТипыКПП {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    КоличествоПередач: string | null;
    Parent: Catalog_ТипыКПП | null | DeferredContent;
}
export interface Document_БюджетДоходовИРасходов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    Комментарий: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснованиеВыручка_Key: string | null;
    ДокументОснованиеСебестоимость: string | null;
    КоличествоПериодовВыручка: number | null;
    КоличествоПериодовСебестоимость: number | null;
    КоэффициентРостаВыручка: string | null;
    КоэффициентРостаСебестоимость: string | null;
    КоэффициентСезонностиВыручка: string | null;
    КоэффициентСезонностиСебестоимость: string | null;
    ЗаполнятьСтатьиВыручки: boolean | null;
    ЗаполнитьСтатьиСебестоимость: boolean | null;
    ЗаполнитьСтатьиНакладныхДоходовИРасходов: boolean | null;
    СпособРасчетаВыручки: number | null;
    СпособРасчетаСебестоимости: number | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    РасходыИДоходы: Array<Document_БюджетДоходовИРасходов_РасходыИДоходы_RowType>;
    ДокументОснованиеСебестоимость_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДокументОснованиеВыручка: Document_БюджетПродаж | null | DeferredContent;
}
export interface Document_БюджетДоходовИРасходов_РасходыИДоходы {
    Ref_Key: string;
    LineNumber: string;
    СтатьяРасходовИДоходов_Key: string | null;
    СуммаДоход: string | null;
    СуммаРасход: string | null;
    СпособЗаполнения: string | null;
    СтатьяРасходовИДоходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Catalog_ТипыКузовов {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Parent: Catalog_ТипыКузовов | null | DeferredContent;
}
export interface Catalog_ТипыМаркировки {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    КодМаркировки: string | null;
}
export interface Document__ЛВГ_РегистрацияДатыСнятияРезерва {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Ответственный_Key: string | null;
    ХозОперация_Key: string | null;
    Состав: Array<Document__ЛВГ_РегистрацияДатыСнятияРезерва_Состав_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Ответственный: Catalog_Пользователи | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document__ЛВГ_РегистрацияДатыСнятияРезерва_Состав {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЗаказПокупателя_Key: string | null;
    СтараяДата: string | null;
    НоваяДата: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЗаказПокупателя: Document_ЗаказПокупателя | null | DeferredContent;
}
export interface Catalog_ТипыНоменклатуры {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ВидНоменклатуры: string | null;
    Весовой: boolean | null;
    ИспользованиеЕдиницИзмерения: number | null;
    ИспользованиеХарактеристик: number | null;
    ОсновнаяБазоваяЕдиницаИзмерения_Key: string | null;
    ИспользованиеШтрихКодов: number | null;
    АвтоСписаниеХарактеристик: string | null;
    ОграничениеДанныхХарактеристик: string | null;
    ОсновнойТипЭксплуатации_Key: string | null;
    УникальностьСерийногоНомера: boolean | null;
    УчетЦенТолькоВРазрезеДопПараметров: boolean | null;
    ЕНВДУСН: boolean | null;
    ПризнакПредметаРасчета: string | null;
    ВедетсяМаркировка: boolean | null;
    МаркировкаОбязательная: boolean | null;
    ТипМаркировки_Key: string | null;
    Parent: Catalog_ТипыНоменклатуры | null | DeferredContent;
    ОсновнаяБазоваяЕдиницаИзмерения: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
    ОсновнойТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
    ТипМаркировки: Catalog_ТипыМаркировки | null | DeferredContent;
}
export interface Catalog_ТипыОбслуживания {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    СтатьяДоходовИРасходов_Key: string | null;
    СтатьяДоходовИРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Catalog_ТипыОплат {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    ВидОплаты: string | null;
    Объект: string | null;
    ТипОплатыККТ: string | null;
}
export interface Catalog_ТипыПлатежныхКарт {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
}
export interface Catalog_ТипыСалона {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Parent: Catalog_ТипыСалона | null | DeferredContent;
}
export interface Catalog_ТипыСкидок {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    РучнаяСкидка: boolean | null;
    СпособВычисления: string | null;
    ЗначениеСкидки: string | null;
    НакопительнаяСумма: string | null;
    СуммаДокумента: string | null;
    ПериодДействияС: string | null;
    ПериодДействияПо: string | null;
    ДействуетДляКарточек_Key: string | null;
    ФлагВытеснения: boolean | null;
    ВидСкидки: string | null;
    ЭтоПодарок: boolean | null;
    ВидСвойства_Key: string | null;
    ИспользоватьДляФронтОфиса: boolean | null;
    ИспользоватьДляБэкОфиса: boolean | null;
    ИспользоватьДляТерминалов: boolean | null;
    ОкруглятьВБольшуюСторону: boolean | null;
    Точность: number | null;
    Parent: Catalog_ТипыСкидок | null | DeferredContent;
    ДействуетДляКарточек: Catalog_Карточки | null | DeferredContent;
}
export interface Catalog_ТипыЦен {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Рассчитывается: boolean | null;
    БазовыйТипЦен_Key: string | null;
    ВалютаЦены_Key: string | null;
    ВВалютеУчета: boolean | null;
    ЦенаВключаетНДС: boolean | null;
    ПроцентСкидкиНаценки: string | null;
    ОкруглятьВБольшуюСторону: boolean | null;
    Комментарий: string | null;
    Точность: number | null;
    Закупка: boolean | null;
    Продажа: boolean | null;
    РегистрироватьЦеныПоПриходу: boolean | null;
    ВидОплаты: string | null;
    ВключатьВПрайсЛист: boolean | null;
    АлгоритмПолученияЦены: string | null;
    ДляРабот: boolean | null;
    ДляТоваров: boolean | null;
    ДляАвтомобилей: boolean | null;
    ПроцентыСкидкиНаценки: Array<Catalog_ТипыЦен_ПроцентыСкидкиНаценки_RowType>;
    БазовыйТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ВалютаЦены: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_ТипыЦен_ПроцентыСкидкиНаценки {
    Ref_Key: string;
    LineNumber: string;
    ТипНоменклатуры_Key: string | null;
    ПроцентСкидкиНаценки: string | null;
    ТипНоменклатуры: Catalog_ТипыНоменклатуры | null | DeferredContent;
}
export interface Catalog_ТипыЭксплуатации {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    СпособНачисленияАмортизации: string | null;
    АмортизационнаяГруппа: string | null;
    Консервирование: boolean | null;
    СтатьяРасходовПоАмортизации_Key: string | null;
    СтатьяРасходовПоАмортизации: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Catalog_ТребованияКТранспортнымСредствам {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Номер: string | null;
    НаименованиеПолное: string | null;
    Описание: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
    ДиапазонЗначений: Array<Catalog_ТребованияКТранспортнымСредствам_ДиапазонЗначений_RowType>;
    Parent: Catalog_ТребованияКТранспортнымСредствам | null | DeferredContent;
}
export interface Catalog_ТребованияКТранспортнымСредствам_ДиапазонЗначений {
    Ref_Key: string;
    LineNumber: string;
    КатегорияТранспортногоСредства_Key: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
    КатегорияТранспортногоСредства: Catalog_КатегорииТранспортныхСредств | null | DeferredContent;
}
export interface Catalog_УчетныеЗаписиЭлектроннойПочты {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    POP3Сервер: string | null;
    SMTPСервер: string | null;
    АдресЭлектроннойПочты: string | null;
    ВремяОжиданияСервера: number | null;
    Логин: string | null;
    ЛогинSMTP: string | null;
    Пароль: string | null;
    ПарольSMTP: string | null;
    Пользователь: string | null;
    ПортPOP3: string | null;
    ПортSMTP: string | null;
    УдалятьСообщенияССервера: boolean | null;
    КоличествоДнейУдаленияПисемССервера: number | null;
    АвтоПолучениеОтправкаСообщений: boolean | null;
    ИнтервалАвтоПолученияОтправкиСообщений: string | null;
    ДействиеАвтополученияОтправкиСообщений: string | null;
    АвтосохранениеПисем: boolean | null;
    ИнтервалАвтосохраненияПисем: number | null;
    АвтоматическаяУстановкаПометкиРассмотрено: boolean | null;
    ИнтервалАвтоматическойУстановкиОтметкиРассмотрено: number | null;
    УдалятьПисьмаССервераЧерез: number | null;
    АвтоматическаяУстановкаПометкиРассмотреноПриОтвете: boolean | null;
    ОбщийДоступ: boolean | null;
    ОтветственныйЗаАвтоПолучениеОтправкуСообщений_Key: string | null;
    ОповещатьОбАвтополученииПочты: boolean | null;
    ЭтоУчетнаяЗаписьНовостей: boolean | null;
    АдресЭлектроннойПочтыДляОтвета: string | null;
    АутентификацияSMTP: string | null;
    АутентификацияPOP3: string | null;
    POP3ПередSMTP: boolean | null;
    ИспользоватьPOPSSL: boolean | null;
    ИспользоватьSMTPSSL: boolean | null;
    Пользователи: Array<Catalog_УчетныеЗаписиЭлектроннойПочты_Пользователи_RowType>;
    ОтветственныйЗаАвтоПолучениеОтправкуСообщений: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_УчетныеЗаписиЭлектроннойПочты_Пользователи {
    Ref_Key: string;
    LineNumber: string;
    Пользователь_Key: string | null;
    Администрирование: boolean | null;
    Редактирование: boolean | null;
    Транспорт: boolean | null;
    УчетнаяЗаписьПоУмолчанию: boolean | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Catalog_ХарактеристикиНоменклатуры {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Owner: string | null;
    DeletionMark: boolean | null;
    ДатаИзготовления: string | null;
    СрокГодности: string | null;
    СерийныйНомер: string | null;
    Сертификат_Key: string | null;
    Качество_Key: string | null;
    Сортировка: string | null;
    Owner_Type: string | null;
    Сертификат: Catalog_ПодтверждающиеДокументы | null | DeferredContent;
    Качество: Catalog_Качество | null | DeferredContent;
}
export interface Document_РеализацияТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Карточка_Key: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ЗакрытиеЗаказовПоПодразделению: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Комитент_Key: string | null;
    ДоговорКомитента_Key: string | null;
    КоличествоКНачислению: string | null;
    КоличествоКСписанию: string | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Товары: Array<Document_РеализацияТоваров_Товары_RowType>;
    КодыМаркировки: Array<Document_РеализацияТоваров_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Комитент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорКомитента: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_РеализацияТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтатьяДоходов_Key: string | null;
    Ячейка_Key: string | null;
    СуммаСкидкиБонусами: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    СтатьяДоходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_РеализацияТоваров_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_ХозОперации {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    DeletionMark: boolean | null;
    Parent: Catalog_ХозОперации | null | DeferredContent;
}
export interface Catalog_Цвета {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Артикул: string | null;
    ЦветПоГИБДД: string | null;
}
export interface Catalog_ЦенныеБумаги {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Подразделение_Key: string | null;
    Организация_Key: string | null;
    ДатаПринятияКУчету: string | null;
    ОбращаетсяНаОрганизованномРынке: boolean | null;
    ПервичныйВладелец: boolean | null;
    ПредполагаемаяДатаПродажи: string | null;
    Номинал: string | null;
    ВалютаДенежныхСредств_Key: string | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ВалютаДенежныхСредств: Catalog_Валюты | null | DeferredContent;
}
export interface Catalog_ШаблоныТекстовыхСообщений {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    ТипОбъектаМетаданных: string | null;
    ОбъектМетаданных: string | null;
    ТабличнаяЧастьОбъектаМетаДанных: string | null;
    Шаблон: string | null;
    СоответствиеРеквизитовИЗамен: Array<Catalog_ШаблоныТекстовыхСообщений_СоответствиеРеквизитовИЗамен_RowType>;
    Parent: Catalog_ШаблоныТекстовыхСообщений | null | DeferredContent;
}
export interface Catalog_ШаблоныТекстовыхСообщений_СоответствиеРеквизитовИЗамен {
    Ref_Key: string;
    LineNumber: string;
    Представление: string | null;
    Имя: string | null;
    Мнемоника: string | null;
    Имя_Type: string | null;
}
export interface Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    СтрокаПодключения: string | null;
    КлючПодключения: string | null;
    СоздоватьНоменклатуру: boolean | null;
    СоздаватьКонтрагентов: boolean | null;
    СтранаПроизводителяПоУмолчанию_Key: string | null;
    ГруппаНоменклатуры_Key: string | null;
    ГруппаКонтрагентов_Key: string | null;
    ГруппаПоставщиков_Key: string | null;
    ВалютаУчета_Key: string | null;
    ТипНоменклатуры_Key: string | null;
    БазоваяЕдиницаИзмерения_Key: string | null;
    СтавкаНДС_Key: string | null;
    ОбменРазрешен: boolean | null;
    ДатаНачала: string | null;
    Организация_Key: string | null;
    Подразделение_Key: string | null;
    ТипЦен_Key: string | null;
    ТипЦенЗакупка_Key: string | null;
    СкладРезерва_Key: string | null;
    УстанавливатьЦену: boolean | null;
    НоменклатураТипЦен_Key: string | null;
    НоменклатураТипЦенЗакупки_Key: string | null;
    ПодразделениеЦены_Key: string | null;
    ИнтервалОбмена: string | null;
    ВыгружатьНаличие: boolean | null;
    ТолькоСвободныйОстаток: boolean | null;
    ТипЦенНаличие_Key: string | null;
    ПодразделениеЦеныНаличие_Key: string | null;
    ИмяПрайса: string | null;
    ИнтервалВыгрузкиНаличия: string | null;
    ВыгружатьИнформациюПоАналогам: boolean | null;
    ТестовыйРежим: boolean | null;
    ОбменСПомощьюРегламентногоЗадания: boolean | null;
    СвойствоВес_Key: string | null;
    ИсключитьИзВыгрузкиСклады: Array<Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru_ИсключитьИзВыгрузкиСклады_RowType>;
    ИсключитьИзВыгрузкиНоменклатуру: Array<Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru_ИсключитьИзВыгрузкиНоменклатуру_RowType>;
    СтранаПроизводителяПоУмолчанию: Catalog_КлассификаторСтранМира | null | DeferredContent;
    ГруппаНоменклатуры: Catalog_Номенклатура | null | DeferredContent;
    ГруппаКонтрагентов: Catalog_Контрагенты | null | DeferredContent;
    ГруппаПоставщиков: Catalog_Контрагенты | null | DeferredContent;
    ВалютаУчета: Catalog_Валюты | null | DeferredContent;
    ТипНоменклатуры: Catalog_ТипыНоменклатуры | null | DeferredContent;
    БазоваяЕдиницаИзмерения: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенЗакупка: Catalog_ТипыЦен | null | DeferredContent;
    СкладРезерва: Catalog_СкладыКомпании | null | DeferredContent;
    НоменклатураТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    НоменклатураТипЦенЗакупки: Catalog_ТипыЦен | null | DeferredContent;
    ПодразделениеЦены: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипЦенНаличие: Catalog_ТипыЦен | null | DeferredContent;
    ПодразделениеЦеныНаличие: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru_ИсключитьИзВыгрузкиСклады {
    Ref_Key: string;
    LineNumber: string;
    СкладКомпании_Key: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru_ИсключитьИзВыгрузкиНоменклатуру {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface Catalog_СтатусыЗаказаПокупателя_AlfaAvto1C_ru {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Цвет: string | null;
}
export interface Catalog__ЛВГ_Компании {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    Parent_Key: string | null;
    IsFolder: boolean | null;
    DeletionMark: boolean | null;
    Куратор_Key: string | null;
    Автор_Key: string | null;
    ЮрЛица: Array<Catalog__ЛВГ_Компании_ЮрЛица_RowType>;
    Parent: Catalog__ЛВГ_Компании | null | DeferredContent;
    Куратор: Catalog_Сотрудники | null | DeferredContent;
    Автор: Catalog_Сотрудники | null | DeferredContent;
}
export interface Catalog__ЛВГ_Компании_ЮрЛица {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    КураторЮрлица_Key: string | null;
    ИНН: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    КураторЮрлица: Catalog_Сотрудники | null | DeferredContent;
}
export interface Document_БюджетОказанияУслугПоАвтоработам {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    ДокументОснование: string | null;
    КоличествоПериодов: number | null;
    Комментарий: string | null;
    КоэффициентРоста: string | null;
    КоэффициентСезонности: string | null;
    КурсДокумента: string | null;
    МодельПрогнозирования: string | null;
    Организация_Key: string | null;
    Параметр1: string | null;
    Параметр2: string | null;
    Параметр3: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПланирования: boolean | null;
    РасчетСезонности: boolean | null;
    СпособПоследнегоЗаполнения: number | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ТипАнализа: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СмещениеПланирования: number | null;
    КоличествоСезонов: number | null;
    НеУчитыватьПериодыБезДанных: boolean | null;
    СпособОкругления: number | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Работы: Array<Document_БюджетОказанияУслугПоАвтоработам_Работы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_БюджетОказанияУслугПоАвтоработам_Работы {
    Ref_Key: string;
    LineNumber: string;
    Работа_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    СуммаВсегоУпр: string | null;
    СуммаНДС: string | null;
    Работа: Catalog_Автоработы | null | DeferredContent;
}
export interface Catalog__ЛВГ_СпособыДоставки {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    АдресДоставки: string | null;
    Сектор: string | null;
    Контрагент_Key: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
}
export interface Catalog__ЛВГ_Перевозчики {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    СтоимостьДоставки: string | null;
    Состав: Array<Catalog__ЛВГ_Перевозчики_Состав_RowType>;
}
export interface Catalog__ЛВГ_Перевозчики_Состав {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Document__ЛВГ_ПроверкаРСО {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВладелецТовара: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование_Key: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document__ЛВГ_ПроверкаРСО_Товары_RowType>;
    ВладелецТовара_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ДокументОснование: Document_РасходныйСкладскойОрдер | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document__ЛВГ_ПроверкаРСО_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ШтрихКод: string | null;
    КоличествоПроверки: string | null;
    КоличествоРазница: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Catalog__ЛВГ_ПрайсВПути {
    Ref_Key: string;
    Predefined: boolean | null;
    PredefinedDataName: string | null;
    DataVersion: string | null;
    Description: string | null;
    Code: string | null;
    DeletionMark: boolean | null;
    Инвойс: string | null;
}
export interface Document_SMS {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Входящее_Исходящее: string | null;
    ТекстСообщения: string | null;
    ОтчетОДоставке: boolean | null;
    НомерОтправителя: string | null;
    GUIDSMSСообщения: string | null;
    СтатусСтрокой: string | null;
    Автор_Key: string | null;
    СписокПолучателей: string | null;
    АвтотекстБулево: boolean | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    КонецПериодаЗапрета: string | null;
    НачалоОтправки: string | null;
    НачалоПериодаЗапрета: string | null;
    НеОтправлятьSMS: boolean | null;
    РавномернаяРассылка: boolean | null;
    ФлагАктуальность: boolean | null;
    Актуальность: string | null;
    Статус: string | null;
    Получатели: Array<Document_SMS_Получатели_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_SMS_Получатели {
    Ref_Key: string;
    LineNumber: string;
    НомерТелефона: string | null;
    Статус: string | null;
    ДатаЗавершения: string | null;
    ОписаниеОшибки: string | null;
    GUID_SMS: string | null;
    Контрагент: string | null;
    ТекстСообщения: string | null;
    КонтактнаяИнформация: string | null;
    ВладелецКИ: string | null;
    ТипКонтактнойИнформации: string | null;
    Миллисекунда: number | null;
    Контрагент_Type: string | null;
    ВладелецКИ_Type: string | null;
}
export interface Document_АвансовыйОтчет {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ПериодС: string | null;
    ПериодПо: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ТипЦен_Key: string | null;
    СкладКомпании_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Расходы: Array<Document_АвансовыйОтчет_Расходы_RowType>;
    Товары: Array<Document_АвансовыйОтчет_Товары_RowType>;
    ВыданныеАвансы: Array<Document_АвансовыйОтчет_ВыданныеАвансы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_АвансовыйОтчет_Расходы {
    Ref_Key: string;
    LineNumber: string;
    ДатаРасхода: string | null;
    ДокументРасхода: string | null;
    Содержание: string | null;
    Сумма: string | null;
    СтатьяРасхода_Key: string | null;
    Контрагент_Key: string | null;
    Договор_Key: string | null;
    Сделка: string | null;
    НаРасчеты: boolean | null;
    Сделка_Type: string | null;
    СтатьяРасхода: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Договор: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_АвансовыйОтчет_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_АвансовыйОтчет_ВыданныеАвансы {
    Ref_Key: string;
    LineNumber: string;
    ДокументОснование: string | null;
    Сумма: string | null;
    ДокументОснование_Type: string | null;
}
export interface Document_АвтоОбъявление {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Идентификатор: string | null;
    Сервис: string | null;
    Автомобиль_Key: string | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    Файл_Base64Data: string | null;
    Состояние: string | null;
    ЦенаАвтомобиля: string | null;
    Активно: boolean | null;
    ДокументОснование_Type: string | null;
    Файл_Type: string | null;
    Файл: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_АктПриемаПередачиЦенныхБумаг {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    СтатьяДДС_Key: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    КурсВалютыУпр: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ЦенныеБумаги: Array<Document_АктПриемаПередачиЦенныхБумаг_ЦенныеБумаги_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_АктПриемаПередачиЦенныхБумаг_ЦенныеБумаги {
    Ref_Key: string;
    LineNumber: string;
    ЦеннаяБумага_Key: string | null;
    Сумма: string | null;
    Номинал: string | null;
    Количество: string | null;
    ЦеннаяБумага: Catalog_ЦенныеБумаги | null | DeferredContent;
}
export interface InformationRegister_НакоплениеСумм {
    Контрагент_Key: string;
    Карточка_Key: string;
    ПериодНакопления: string;
    Подразделение_Key: string;
    Документ: string;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
    Документ_Type: string;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_АктРазногласий {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    ТипЦенРабот_Key: string | null;
    ВидРемонта_Key: string | null;
    Заказчик_Key: string | null;
    Автомобиль_Key: string | null;
    Цех_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    Проект_Key: string | null;
    ВидОплаты: string | null;
    СуммаДокумента: string | null;
    СуммаНоменклатурыДокумента: string | null;
    СуммаРаботДокумента: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    СкидкаНаценкаРаботы_Key: string | null;
    ЗначениеСкидкиНаценкиРабот: string | null;
    СуммаСкидкиНаценкиРабот: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Товары: Array<Document_АктРазногласий_Товары_RowType>;
    Работы: Array<Document_АктРазногласий_Работы_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
    Заказчик: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценкаРаботы: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_АктРазногласий_Товары {
    Ref_Key: string;
    LineNumber: string;
    ПоЗаказНаряду: boolean | null;
    Подтверждение: boolean | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоПоЗаказНаряду: string | null;
    КоличествоРазница: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияПоЗаказНаряду_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоЗаказНаряду: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоЗаказНаряду_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоЗаказНаряду: string | null;
    СуммаНДСРазница: string | null;
    ПроцентСкидки: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидки: string | null;
    СуммаСкидкиСтроки: string | null;
    СуммаСкидкиПоЗаказНаряду: string | null;
    СуммаСкидкиРазница: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоЗаказНаряду: string | null;
    СуммаВсегоРазница: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЕдиницаИзмеренияПоЗаказНаряду: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоЗаказНаряду: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_АктРазногласий_Работы {
    Ref_Key: string;
    LineNumber: string;
    ПоЗаказНаряду: boolean | null;
    Подтверждение: boolean | null;
    Работа_Key: string | null;
    Количество: string | null;
    КоличествоПоЗаказНаряду: string | null;
    КоличествоРазница: string | null;
    Нормочас_Key: string | null;
    НормочасПоЗаказНаряду_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоЗаказНаряду: string | null;
    КоэффициентРазница: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоЗаказНаряду_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоЗаказНаряду: string | null;
    СуммаНДСРазница: string | null;
    ПроцентСкидки: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидки: string | null;
    СуммаСкидкиСтроки: string | null;
    СуммаСкидкиПоЗаказНаряду: string | null;
    СуммаСкидкиРазница: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоЗаказНаряду: string | null;
    СуммаВсегоРазница: string | null;
    Работа: Catalog_Автоработы | null | DeferredContent;
    Нормочас: Catalog_Нормочасы | null | DeferredContent;
    НормочасПоЗаказНаряду: Catalog_Нормочасы | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоЗаказНаряду: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_АктСверкиВзаиморасчетов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    КурсВалютыУпр: string | null;
    КурсДокумента: string | null;
    Организация_Key: string | null;
    ОстатокНаНачало: string | null;
    ПодразделениеКомпании_Key: string | null;
    Расхождение: string | null;
    РегламентированныйУчет: boolean | null;
    СверкаСогласована: boolean | null;
    СуммаДокументаПриход: string | null;
    СуммаДокументаПриходК: string | null;
    СуммаДокументаРасход: string | null;
    СуммаДокументаРасходК: string | null;
    ХозОперация_Key: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ПоДаннымОрганизации: Array<Document_АктСверкиВзаиморасчетов_ПоДаннымОрганизации_RowType>;
    ПоДаннымКонтрагента: Array<Document_АктСверкиВзаиморасчетов_ПоДаннымКонтрагента_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_АктСверкиВзаиморасчетов_ПоДаннымОрганизации {
    Ref_Key: string;
    LineNumber: string;
    Дата: string | null;
    Документ: string | null;
    Представление: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    УвеличениеДолга: string | null;
    УменьшениеДолга: string | null;
    Документ_Type: string | null;
    Сделка_Type: string | null;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_АктСверкиВзаиморасчетов_ПоДаннымКонтрагента {
    Ref_Key: string;
    LineNumber: string;
    Дата: string | null;
    Документ: string | null;
    Представление: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    УвеличениеДолга: string | null;
    УменьшениеДолга: string | null;
    Документ_Type: string | null;
    Сделка_Type: string | null;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_Амортизация {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Активы: Array<Document_Амортизация_Активы_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_Амортизация_Активы {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    БалансоваяСтоимость: string | null;
    НакопленнаяАмортизация: string | null;
    ПроцентАмортизации: string | null;
    СуммаАмортизации: string | null;
    ОстаточнаяСтоимость: string | null;
    Выработка: string | null;
    СтатьяРасходовПоАмортизации_Key: string | null;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
    СтатьяРасходовПоАмортизации: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_БюджетДДС {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    ДокументОснование_Key: string | null;
    ЗначениеПроцента: string | null;
    ИспользоватьРаздельныеГрафикиПогашения: boolean | null;
    КоличествоПериодов: number | null;
    Комментарий: string | null;
    НачальноеСмещение: number | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СпособАвтозаполнения: boolean | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    СтатьиДДС: Array<Document_БюджетДДС_СтатьиДДС_RowType>;
    ГрафикРаспределенияДС: Array<Document_БюджетДДС_ГрафикРаспределенияДС_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ДокументОснование: Document_БюджетДДС | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_БюджетДДС_СтатьиДДС {
    Ref_Key: string;
    LineNumber: string;
    СтатьяДДС_Key: string | null;
    БазоваяСуммаУпр: string | null;
    БазовыйБюджет: string | null;
    БазовыйБюджет_Type: string | null;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
}
export interface Document_БюджетДДС_ГрафикРаспределенияДС {
    Ref_Key: string;
    LineNumber: string;
    СтатьяДДС_Key: string | null;
    Период: number | null;
    Процент: string | null;
    СуммаПогашенияУпр: string | null;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
}
export interface Document_НазначениеСкидокСтроки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаНачалаДействия: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Скидки: Array<Document_НазначениеСкидокСтроки_Скидки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_НазначениеСкидокСтроки_Скидки {
    Ref_Key: string;
    LineNumber: string;
    Скидка_Key: string | null;
    ФлагВытеснения: boolean | null;
    ЗначениеСкидки: string | null;
    Номенклатура: string | null;
    ТипНоменклатуры_Key: string | null;
    Свойство: string | null;
    Количество: string | null;
    Правило: string | null;
    СуммаСтроки: string | null;
    ДисконтнаяКарта_Key: string | null;
    СуммаНакопления: string | null;
    НачВремя: string | null;
    КонВремя: string | null;
    ДниНедели: string | null;
    ВидПрайсЛистаПодарка_Key: string | null;
    МаксимальнаяСуммаПодарка: string | null;
    СкладКомпании_Key: string | null;
    ИдентификаторСкидки: string | null;
    СкидкаНаТовары: boolean | null;
    СкидкаНаРаботы: boolean | null;
    Номенклатура_Type: string | null;
    Свойство_Type: string | null;
    Скидка: Catalog_ТипыСкидок | null | DeferredContent;
    ТипНоменклатуры: Catalog_ТипыНоменклатуры | null | DeferredContent;
    ДисконтнаяКарта: Catalog_Карточки | null | DeferredContent;
    ВидПрайсЛистаПодарка: Catalog_ВидыПрайсЛистов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_БюджетЗакупок {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    ДокументОснование: string | null;
    КоличествоПериодов: number | null;
    Комментарий: string | null;
    КоэффициентРоста: string | null;
    КоэффициентСезонности: string | null;
    КурсДокумента: string | null;
    МетодыРаспределенияКатегорий: string | null;
    МодельПрогнозирования: string | null;
    ОкруглятьВБольшуюСторону: boolean | null;
    Организация_Key: string | null;
    Параметр1: string | null;
    Параметр2: string | null;
    Параметр3: string | null;
    ПараметрУправленияРаспределением: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПланирования: boolean | null;
    РасчетСезонности: boolean | null;
    СпособПоследнегоЗаполнения: number | null;
    СпособУчетаОстатков: string | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ТипАнализа: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СмещениеПланирования: number | null;
    КоличествоСезонов: number | null;
    НеУчитыватьПериодыБезДанных: boolean | null;
    СпособОкругления: number | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_БюджетЗакупок_Товары_RowType>;
    Услуги: Array<Document_БюджетЗакупок_Услуги_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_БюджетЗакупок_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаНДС: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетЗакупок_Услуги {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаВсегоРег: string | null;
    СуммаНДС: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетЗакупокАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    ДокументОснование: string | null;
    КоличествоПериодов: number | null;
    Комментарий: string | null;
    КоэффициентРоста: string | null;
    КоэффициентСезонности: string | null;
    КурсДокумента: string | null;
    МетодыРаспределенияКатегорий: string | null;
    МодельПрогнозирования: string | null;
    Организация_Key: string | null;
    Параметр1: string | null;
    Параметр2: string | null;
    Параметр3: string | null;
    ПараметрУправленияРаспределением: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПланирования: boolean | null;
    РасчетСезонности: boolean | null;
    СпособПоследнегоЗаполнения: number | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ТипАнализа: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СмещениеПланирования: number | null;
    КоличествоСезонов: number | null;
    НеУчитыватьПериодыБезДанных: boolean | null;
    СпособОкругления: number | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_БюджетЗакупокАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_БюджетЗакупокАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаНДС: string | null;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface InformationRegister_ДоступКСправочникам {
    Пользователь_Key: string;
    Право_Key: string;
    Объект: string;
    ДоступЕсть: boolean | null;
    Объект_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_БюджетПродаж {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    ДокументОснование_Key: string | null;
    КоличествоПериодов: number | null;
    Комментарий: string | null;
    КоэффициентРостаПродаж: string | null;
    КоэффициентСезонности: string | null;
    КурсДокумента: string | null;
    МетодыРаспределенияКатегорий: string | null;
    МодельПрогнозирования: string | null;
    ОкруглятьВБольшуюСторону: boolean | null;
    Организация_Key: string | null;
    Параметр1: string | null;
    Параметр2: string | null;
    Параметр3: string | null;
    ПараметрУправленияРаспределением: boolean | null;
    ПланированиеСебестоимости: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПланирования: boolean | null;
    РасчетСезонности: boolean | null;
    СебестоимостьУпрИтого: string | null;
    СпособПоследнегоЗаполнения: number | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ТипАнализа: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СпособОкругления: number | null;
    НеУчитыватьПериодыБезДанных: boolean | null;
    КоличествоСезонов: number | null;
    СмещениеПланирования: number | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_БюджетПродаж_Товары_RowType>;
    Услуги: Array<Document_БюджетПродаж_Услуги_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ДокументОснование: Document_БюджетПродаж | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_БюджетПродаж_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаВсегоРег: string | null;
    СебестоимостьУпр: string | null;
    СуммаНДС: string | null;
    НормативнаяЦена: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетПродаж_Услуги {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаВсегоРег: string | null;
    СуммаНДС: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетПродажАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДатаПланирования: string | null;
    ДокументОснование: string | null;
    КоличествоПериодов: number | null;
    Комментарий: string | null;
    КоэффициентРоста: string | null;
    КоэффициентСезонности: string | null;
    КурсДокумента: string | null;
    МетодыРаспределенияКатегорий: string | null;
    МодельПрогнозирования: string | null;
    Организация_Key: string | null;
    Параметр1: string | null;
    Параметр2: string | null;
    Параметр3: string | null;
    ПараметрУправленияРаспределением: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПланирования: boolean | null;
    РасчетСезонности: boolean | null;
    СпособПоследнегоЗаполнения: number | null;
    СуммаДокумента: string | null;
    СценарийПланирования_Key: string | null;
    ТипАнализа: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СмещениеПланирования: number | null;
    КоличествоСезонов: number | null;
    НеУчитыватьПериодыБезДанных: boolean | null;
    СпособОкругления: number | null;
    ПланированиеСебестоимости: boolean | null;
    СебестоимостьУпрИтого: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_БюджетПродажАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СценарийПланирования: Catalog_СценарииПланирования | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_БюджетПродажАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    НормативнаяЦена: string | null;
    СебестоимостьУпр: string | null;
    СуммаНДС: string | null;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface Document_ВводВОборотКодовМаркировки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Ответственный_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование_Key: string | null;
    Комментарий: string | null;
    Статус: string | null;
    СпособВводаВОборот: string | null;
    Товары: Array<Document_ВводВОборотКодовМаркировки_Товары_RowType>;
    КодыМаркировки: Array<Document_ВводВОборотКодовМаркировки_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Ответственный: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДокументОснование: Document_ЗаказКодовМаркировки | null | DeferredContent;
}
export interface Document_ВводВОборотКодовМаркировки_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    СтранаПроизводства_Key: string | null;
    РегистрационныйНомерДТ: string | null;
    ДатаРегистрацииДТ: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответсвия: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтранаПроизводства: Catalog_КлассификаторСтранМира | null | DeferredContent;
}
export interface Document_ВводВОборотКодовМаркировки_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface InformationRegister_АктивныеБонусныеПрограммы {
    Period: string;
    БонуснаяПрограмма_Key: string;
    Активна: boolean | null;
    БонуснаяПрограмма: Catalog_БонусныеПрограммы | null | DeferredContent;
}
export interface Document_ВводВЭксплуатацию {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ПодразделениеПолучатель_Key: string | null;
    МОЛ_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ВводВЭксплуатацию_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ПодразделениеПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ВводВЭксплуатацию_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Актив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    БалансоваяСтоимость: string | null;
    МОЛ_Key: string | null;
    СтатьяРасходовПоАмортизации_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    Актив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    СтатьяРасходовПоАмортизации: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ВводВЭксплуатациюАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ПодразделениеПолучатель_Key: string | null;
    МОЛ_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ВводВЭксплуатациюАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ПодразделениеПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ВводВЭксплуатациюАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    БалансоваяСтоимость: string | null;
    МОЛ_Key: string | null;
    МаксимальнаяПродолжительностьЭксплуатации: number | null;
    МаксимальныйПробег: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Актив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
}
export interface Document_ВводОстатковАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СуммаДокумента: string | null;
    СтатьяОприходованияТМЦ_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ВводОстатковАвтомобилей_Автомобили_RowType>;
    Опции: Array<Document_ВводОстатковАвтомобилей_Опции_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяОприходованияТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_ВводОстатковАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ГТД_Key: string | null;
    АвтомобильБУ: boolean | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ВводОстатковАвтомобилей_Опции {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ВводОстатковВзаиморасчетов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДебет: string | null;
    СуммаКредит: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Состав: Array<Document_ВводОстатковВзаиморасчетов_Состав_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
}
export interface Document_ВводОстатковВзаиморасчетов_Состав {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    СуммаДебет: string | null;
    СуммаКредит: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Сделка_Type: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface InformationRegister_ГрафикРаботыРесурсов {
    Ресурс1: string;
    Ресурс2: string;
    Объект: string;
    Дата: string;
    НачалоРабочегоВремени: string;
    КонецРабочегоВремени: string;
    Смена_Key: string;
    Продолжительность: string | null;
    КоличествоНатуральныхЕдиниц: string | null;
    НапомнитьЗа: string | null;
    ХозОперация_Key: string | null;
    Авторабота_Key: string | null;
    Ресурс1_Type: string;
    Ресурс2_Type: string;
    Объект_Type: string;
    Смена: Catalog_Смены | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
}
export interface Document_ВводОстатковНакопительныхСумм {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Накопления: Array<Document_ВводОстатковНакопительныхСумм_Накопления_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ВводОстатковНакопительныхСумм_Накопления {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    Карточка_Key: string | null;
    ПериодНакопления: string | null;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
}
export interface InformationRegister_УпущенныйСпрос {
    Period: string;
    АртикулДляПоиска: string;
    Производитель_Key: string;
    Количество: string | null;
    КоличествоОстаток: string | null;
    Автор_Key: string | null;
    Комментарий: string | null;
    Номенклатура_Key: string | null;
    Причина_Key: string | null;
    ИсточникЗапроса_Key: string | null;
    Артикул: string | null;
    Производитель: Catalog_Производители | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Причина: Catalog_ПричиныУпущенногоСпроса | null | DeferredContent;
    ИсточникЗапроса: Catalog_ИсточникиЗапроса | null | DeferredContent;
}
export interface Document_ВводОстатковПрочихАктивов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    Подразделение_Key: string | null;
    МОЛ_Key: string | null;
    СтатьяПриходования_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Активы: Array<Document_ВводОстатковПрочихАктивов_Активы_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    СтатьяПриходования: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_ВводОстатковПрочихАктивов_Активы {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    ДатаВводаВЭксплуатацию: string | null;
    ТипЭксплуатации_Key: string | null;
    ОстаточнаяСтоимость: string | null;
    СуммаАмортизации: string | null;
    СуммаОбслуживания: string | null;
    СрокЭксплуатации: string | null;
    Количество: string | null;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипЭксплуатации: Catalog_ТипыЭксплуатации | null | DeferredContent;
}
export interface InformationRegister_ЖурналСобытийЕАИСТО {
    Period: string;
    ИдентификаторСобытия: string;
    ИдентификаторСвязанногоСобытия: string;
    Документ_Key: string;
    IpАдрес: string;
    ТипСобытия: string | null;
    КонтекстСобытия: string | null;
    Документ: Document_ТехническоеДиагностирование | null | DeferredContent;
}
export interface Document_ВводОстатковТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    СтатьяОприходованияТМЦ_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ВводОстатковТоваров_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ДокументОснование: Document_ПриходныйСкладскойОрдер | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяОприходованияТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ВводОстатковТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовЗапрещенныеПодразделения {
    ПрайсЛист_Key: string;
    ПодразделениеКомпании_Key: string;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_ВводОстатковТоваровВПроизводстве {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    СтатьяОприходованияТМЦ_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    Цех_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ВводОстатковТоваровВПроизводстве_Товары_RowType>;
    КодыМаркировки: Array<Document_ВводОстатковТоваровВПроизводстве_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяОприходованияТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
}
export interface Document_ВводОстатковТоваровВПроизводстве_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ВводОстатковТоваровВПроизводстве_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_Взаимозачет {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    Дебитор_Key: string | null;
    Кредитор_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Состав: Array<Document_Взаимозачет_Состав_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Дебитор: Catalog_Контрагенты | null | DeferredContent;
    Кредитор: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
}
export interface Document_Взаимозачет_Состав {
    Ref_Key: string;
    LineNumber: string;
    ДоговорВзаиморасчетовДебитор_Key: string | null;
    ДоговорВзаиморасчетовКредитор_Key: string | null;
    СделкаДебитор: string | null;
    СделкаКредитор: string | null;
    КурсВалютыДоговораДебитора: string | null;
    КурсВалютыДоговораКредитора: string | null;
    Сумма: string | null;
    СделкаДебитор_Type: string | null;
    СделкаКредитор_Type: string | null;
    ДоговорВзаиморасчетовДебитор: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ДоговорВзаиморасчетовКредитор: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ВозвратВОборотКодовМаркировки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    Комментарий: string | null;
    Статус: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    ТоварОплачен: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответсвия: string | null;
    ВидВозврата: string | null;
    ДокументОснование: string | null;
    Товары: Array<Document_ВозвратВОборотКодовМаркировки_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ВозвратВОборотКодовМаркировки_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ТоварОплачен: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответсвия: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ВозвратОтПокупателяАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Менеджер_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    Карточка_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СкидкаНаценкаАвтомобили_Key: string | null;
    ЗначениеСкидкиНаценкиАвтомобили: string | null;
    СуммаСкидкиНаценкиАвтомобили: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Автомобили: Array<Document_ВозвратОтПокупателяАвтомобилей_Автомобили_RowType>;
    Товары: Array<Document_ВозвратОтПокупателяАвтомобилей_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкидкаНаценкаАвтомобили: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ВозвратОтПокупателяАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ДокументПродажи: string | null;
    СебестоимостьАвтомобиля: string | null;
    ДокументПродажи_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ВозвратОтПокупателяАвтомобилей_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ДокументПродажи: string | null;
    ДокументПродажи_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ВозвратПоставщику {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Товары: Array<Document_ВозвратПоставщику_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ВозвратПоставщику_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ВозвратПоставщикуАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ВозвратПоставщикуАвтомобилей_Автомобили_RowType>;
    Товары: Array<Document_ВозвратПоставщикуАвтомобилей_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ВозвратПоставщикуАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Партия: string | null;
    Партия_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ВозвратПоставщикуАвтомобилей_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ВыводИзОборотаКодовМаркировки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Статус: string | null;
    ПричинаВывода: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    ДатаВыводаИзОборота: string | null;
    Товары: Array<Document_ВыводИзОборотаКодовМаркировки_Товары_RowType>;
    КодыМаркировки: Array<Document_ВыводИзОборотаКодовМаркировки_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ВыводИзОборотаКодовМаркировки_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    Цена: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
}
export interface Document_ВыводИзОборотаКодовМаркировки_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface InformationRegister_КонтактныеЛицаКонтрагентов {
    Ведущий: string;
    Ведомый: string;
    Использование: boolean | null;
    Основной: boolean | null;
    ВидОтношений_Key: string | null;
    Должность_Key: string | null;
    ДатаС: string | null;
    ДатаПо: string | null;
    Ведущий_Type: string;
    Ведомый_Type: string;
    ВидОтношений: Catalog_ВидыВзаимоотношений | null | DeferredContent;
    Должность: Catalog_Должности | null | DeferredContent;
}
export interface Document_ВыводИзЭксплуатацииАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ПодразделениеОтгрузки_Key: string | null;
    СкладКомпании_Key: string | null;
    Активы: Array<Document_ВыводИзЭксплуатацииАвтомобилей_Активы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ПодразделениеОтгрузки: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_ВыводИзЭксплуатацииАвтомобилей_Активы {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Автомобиль_Key: string | null;
    Сумма: string | null;
    Количество: string | null;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Document_Выписка {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    БанковскийСчет_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    СуммаДокументаПриход: string | null;
    СуммаДокументаРасход: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СтатьяДДС_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    НазначениеПлатежа: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДокументОснование: string | null;
    СуммаУслуг: string | null;
    ДатаФР: string | null;
    ДляПробитияНаФР: boolean | null;
    НомерДокумента: string | null;
    НомерСмены: string | null;
    НомерЧека: string | null;
    ФР_Key: string | null;
    ТипСпособаРасчетаККТ: string | null;
    КассаККМ_Key: string | null;
    СкладКомпании_Key: string | null;
    ТипРасчета: string | null;
    Состав: Array<Document_Выписка_Состав_RowType>;
    Товары: Array<Document_Выписка_Товары_RowType>;
    КодыМаркировки: Array<Document_Выписка_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    БанковскийСчет: Catalog_БанковскиеСчета | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ФР: Catalog_Оборудование | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_Выписка_Состав {
    Ref_Key: string;
    LineNumber: string;
    СтатьяДДС_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    СуммаПриход: string | null;
    СуммаРасход: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    КурсВалютыВзаиморасчетов: string | null;
    ПлатежноеПоручениеОснование: string | null;
    НазначениеПлатежа: string | null;
    КоррСчет_Key: string | null;
    ДокументПланирования: string | null;
    СуммаУслуг: string | null;
    ПроцентКомиссии: string | null;
    СуммаРазница: string | null;
    КодВидаДохода: string | null;
    Сделка_Type: string | null;
    ПлатежноеПоручениеОснование_Type: string | null;
    ДокументПланирования_Type: string | null;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_Выписка_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    ХарактеристикаНоменклатуры_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_Выписка_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ВыплатаЗарплаты {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    КассаКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    СтатьяДДС_Key: string | null;
    Основание: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Сотрудники: Array<Document_ВыплатаЗарплаты_Сотрудники_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    КассаКомпании: Catalog_КассыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
}
export interface Document_ВыплатаЗарплаты_Сотрудники {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПланирования_Key: string | null;
    Сумма: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ДокументПланирования: Document_ЗаявкаНаРасходДС | null | DeferredContent;
}
export interface Document_ДоговорПроведенияТехническогоОсмотра {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ПредставительКонтрагента_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    Номенклатура_Key: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Автомобиль_Key: string | null;
    Пробег: string | null;
    ТипПриводаТормознойСистемы: string | null;
    МаркаШин: string | null;
    МассаБезНагрузки: string | null;
    РазрешеннаяМаксимальнаяМасса: string | null;
    Цена: string | null;
    ДатаПроведения: string | null;
    Сотрудник_Key: string | null;
    ТипТоплива: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ПредставительКонтрагента: Catalog_Контрагенты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_ДоговорПроведенияТехническогоОсмотра | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
}
export interface Document_ЖалобаКлиента {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументОснование: string | null;
    ЖалобаСправедлива: boolean | null;
    КИКЛКонтрагента: string | null;
    КИКонтрагента: string | null;
    КЛКонтрагента_Key: string | null;
    Комментарий: string | null;
    КлиентУдовлетворен: boolean | null;
    Контрагент_Key: string | null;
    МнениеКлиента: string | null;
    МнениеОтветственного: string | null;
    МнениеСотрудника: string | null;
    Организация_Key: string | null;
    Ответственный_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    Состояние: string | null;
    Сотрудник_Key: string | null;
    Суть: string | null;
    ХозОперация_Key: string | null;
    ДатаИВремяРеакции: string | null;
    ДатаИВремяРазбора: string | null;
    ДействияПоИсправлению: string | null;
    ДействияПоПредотвращению: string | null;
    Категории: Array<Document_ЖалобаКлиента_Категории_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    КЛКонтрагента: Catalog_Контрагенты | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    Ответственный: Catalog_Сотрудники | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ЖалобаКлиента_Категории {
    Ref_Key: string;
    LineNumber: string;
    Категория_Key: string | null;
    Категория: Catalog_КатегорииЖалобКлиентов | null | DeferredContent;
}
export interface Document_ТестДрайв {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    Комментарий: string | null;
    ДокументОснование_Key: string | null;
    ХозОперация_Key: string | null;
    Автомобиль_Key: string | null;
    Контрагент_Key: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    Состояние: string | null;
    Маршрут_Key: string | null;
    ПробегНаНачало: string | null;
    ПробегНаКонец: string | null;
    РезультатТестДрайва_Key: string | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    НомерТелефона: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    ДатаФактическогоЗавершения: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ДокументОснование: Document_РабочийЛист | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Маршрут: Catalog_МаршрутыТестДрайвов | null | DeferredContent;
    РезультатТестДрайва: Catalog_РезультатКонтакта | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Document_ЗаказВнутренний {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ПодразделениеПолучатель_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ЗаказВнутренний_Товары_RowType>;
    РаспределениеЗаказа: Array<Document_ЗаказВнутренний_РаспределениеЗаказа_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ПодразделениеПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_ЗаказВнутренний_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    Распределено: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ИдентификаторСтроки: string | null;
    Поставщик: string | null;
    КлючСтрокиПоставщика: string | null;
    СрокПоставкиВСтроке: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаказВнутренний_РаспределениеЗаказа {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаказКодовМаркировки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    ДокументОснование: string | null;
    Организация_Key: string | null;
    НомерДоговораСОператором: string | null;
    ДатаДоговораСОператором: string | null;
    ИдентификаторПроизводственногоЗаказа: string | null;
    СпособВыпускаВОборот: string | null;
    Комментарий: string | null;
    Ответственный_Key: string | null;
    Контрагент_Key: string | null;
    ВвозПослеДатыОбязательнойМаркировки: boolean | null;
    ПриобретенПослеНачалаМаркировки: boolean | null;
    Автор_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    Статус: string | null;
    Товары: Array<Document_ЗаказКодовМаркировки_Товары_RowType>;
    СерийныеНомераКодовМаркировки: Array<Document_ЗаказКодовМаркировки_СерийныеНомераКодовМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Организация: Catalog_Организации | null | DeferredContent;
    Ответственный: Catalog_Сотрудники | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ЗаказКодовМаркировки_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    GTIN: string | null;
    КодТовара: string | null;
    Количество: string | null;
    РозничнаяЦена: string | null;
    СпособЗаполненияСерийногоНомера: string | null;
    СтатусУказанияСерии: number | null;
    КодТНВЭД_Key: string | null;
    СпособВыпускаВОборот: string | null;
    Модель: string | null;
    ТоварныйЗнак: string | null;
    СрокГодности: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    КодТНВЭД: Catalog_КлассификаторТНВЭД | null | DeferredContent;
}
export interface Document_ЗаказКодовМаркировки_СерийныеНомераКодовМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    СерийныйНомерМаркировки: string | null;
}
export interface Document_ЗаказНаАвтомобиль {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Заказчик_Key: string | null;
    Карточка_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ПроцентПредоплаты: string | null;
    СуммаПредоплаты: string | null;
    Проект_Key: string | null;
    СрокПоставки: string | null;
    ВидОплаты: string | null;
    Менеджер_Key: string | null;
    СтатусАвтомобиля_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цвет_Key: string | null;
    ЦветКод: string | null;
    ТипСалона_Key: string | null;
    ВнутреннийНомерЗаказа: string | null;
    ЦенаАвтомобиля: string | null;
    МаркетинговаяПрограмма_Key: string | null;
    СкидкаНаценкаНаАвтомобиль_Key: string | null;
    ЗначениеСкидкиНаценкиНаАвтомобиль: string | null;
    СуммаСкидкиНаценкиНаАвтомобиль: string | null;
    ПроцентСкидкиНаАвтомобиль: string | null;
    СуммаСкидкиНаАвтомобиль: string | null;
    СтавкаНДСНаАвтомобиль_Key: string | null;
    СуммаНДСНаАвтомобиль: string | null;
    СуммаВсегоНаАвтомобиль: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Автомобиль_Key: string | null;
    Резервировать: boolean | null;
    РабочийЛист_Key: string | null;
    РабочийЛистКредитногоОтдела_Key: string | null;
    Банк: string | null;
    СрокСнятияРезерва: string | null;
    СебестоимостьАвтомобиля: string | null;
    Опции: Array<Document_ЗаказНаАвтомобиль_Опции_RowType>;
    Товары: Array<Document_ЗаказНаАвтомобиль_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Банк_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Заказчик: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    СтатусАвтомобиля: Catalog_СтатусыАвтомобилей | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Цвет: Catalog_Цвета | null | DeferredContent;
    ТипСалона: Catalog_ТипыСалона | null | DeferredContent;
    МаркетинговаяПрограмма: Catalog_МаркетинговыеПрограммы | null | DeferredContent;
    СкидкаНаценкаНаАвтомобиль: Catalog_ТипыСкидок | null | DeferredContent;
    СтавкаНДСНаАвтомобиль: Catalog_СтавкиНДС | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    РабочийЛист: Document_РабочийЛист | null | DeferredContent;
    РабочийЛистКредитногоОтдела: Document_РабочийЛистКредитногоОтдела | null | DeferredContent;
}
export interface Document_ЗаказНаАвтомобиль_Опции {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ЗаказНаАвтомобиль_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаказОтгружен {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Комментарий: string | null;
    ДокументОснование_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: Document__ЛВГ_ЗаказСобран | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_РеализацияАктивов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Активы: Array<Document_РеализацияАктивов_Активы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_РеализацияАктивов_Активы {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Количество: string | null;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ЗаказНаряд {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    ТипЦенРабот_Key: string | null;
    ВидРемонта_Key: string | null;
    Состояние_Key: string | null;
    Заказчик_Key: string | null;
    Автомобиль_Key: string | null;
    Пробег: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    ЗакрыватьЗаказыТолькоПоДанномуЗаказНаряду: boolean | null;
    ВидОплаты: string | null;
    Карточка_Key: string | null;
    МаркетинговаяПрограмма_Key: string | null;
    Цех_Key: string | null;
    Мастер_Key: string | null;
    Диспетчер_Key: string | null;
    ИсполнителиДляВсехРабот: boolean | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    СкидкаНаценкаРаботы_Key: string | null;
    ЗначениеСкидкиНаценкиРабот: string | null;
    СуммаСкидкиНаценкиРабот: string | null;
    СуммаДокумента: string | null;
    СуммаНоменклатурыДокумента: string | null;
    СуммаРаботДокумента: string | null;
    ВремяВыполненияРабот: string | null;
    ДатаМашинозаезда: string | null;
    ДатаСоздания: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    ДатаЗакрытия: string | null;
    ПлановаяДатаВыдачи: string | null;
    Рекомендации: string | null;
    Гарантии: string | null;
    СервиснаяКампания_Key: string | null;
    ПричинаОбращения: string | null;
    ИсточникИнформации_Key: string | null;
    НаСебестоимость: boolean | null;
    ПробегСледующегоТО: string | null;
    ДатаСледующегоТО: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ВыработкаСотрудниковПоВыполнениюЗаказНаряда: boolean | null;
    СписаниеТоваровПоСебестоимости: boolean | null;
    СогласованнаяСумма: string | null;
    ДопКодыРаспределенныеНаТоварыИРаботы: string | null;
    КоличествоКНачислению: string | null;
    КоличествоКСписанию: string | null;
    НомерТелефона: string | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Товары: Array<Document_ЗаказНаряд_Товары_RowType>;
    Работы: Array<Document_ЗаказНаряд_Работы_RowType>;
    МатериалыЗаказчика: Array<Document_ЗаказНаряд_МатериалыЗаказчика_RowType>;
    Исполнители: Array<Document_ЗаказНаряд_Исполнители_RowType>;
    Материалы: Array<Document_ЗаказНаряд_Материалы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
    Состояние: Catalog_ВидыСостоянийЗаказНарядов | null | DeferredContent;
    Заказчик: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    МаркетинговаяПрограмма: Catalog_МаркетинговыеПрограммы | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Мастер: Catalog_Сотрудники | null | DeferredContent;
    Диспетчер: Catalog_Сотрудники | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценкаРаботы: Catalog_ТипыСкидок | null | DeferredContent;
    СервиснаяКампания: Catalog_СервисныеКампании | null | DeferredContent;
    ИсточникИнформации: Catalog_ИсточникиИнформации | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Document_ЗаказНаряд_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкладКомпании_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
    УправляющийКод: string | null;
    СуммаСкидкиБонусами: string | null;
    ИсточникПродажи: string | null;
    Поставщик: string | null;
    СрокПоставкиВСтроке: string | null;
    КлючСтрокиПоставщика: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаказНаряд_Работы {
    Ref_Key: string;
    LineNumber: string;
    Работа_Key: string | null;
    ИдентификаторРаботы: string | null;
    Количество: string | null;
    Нормочас_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПримечаниеРаботыПечать: string | null;
    ПримечаниеРаботы: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ПакетРабот: string | null;
    НомерПакета: number | null;
    ПакетЗакрыт: boolean | null;
    УправляющийКод: string | null;
    СуммаСкидкиБонусами: string | null;
    ИсточникПродажи: string | null;
    Работа: Catalog_Автоработы | null | DeferredContent;
    Нормочас: Catalog_Нормочасы | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ЗаказНаряд_МатериалыЗаказчика {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаказНаряд_Исполнители {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторРаботы: string | null;
    Исполнитель_Key: string | null;
    Цех_Key: string | null;
    Процент: string | null;
    Исполнитель: Catalog_Сотрудники | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
}
export interface Document_ЗаказНаряд_Материалы {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
    ИдентификаторРаботы: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface InformationRegister_CRM_ТелефонныеЗвонкиИНомера {
    Period: string;
    Пользователь_Key: string;
    ТелефонныйНомер: string;
    Объект: string;
    ВходящийЗвонок: boolean;
    ВнутреннийЗвонок: boolean;
    НепринятыйЗвонок: boolean;
    НеОбработанныйЗвонок: boolean;
    ВремяНачала: string;
    Поле1: string | null;
    Поле2: string | null;
    Поле3: string | null;
    Поле4: string | null;
    Представление: string | null;
    ВремяОкончания: string | null;
    Объект_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_ЗаказПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Автомобиль_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    СкладКомпании_Key: string | null;
    Карточка_Key: string | null;
    ПроцентПредоплаты: string | null;
    СуммаПредоплаты: string | null;
    СрокПоставки: string | null;
    ВидОплаты: string | null;
    Менеджер_Key: string | null;
    КурсВалютыУпр: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ТипЗаказа_Key: string | null;
    СрокСнятияРезерва: string | null;
    GUIDСайта: string | null;
    Товары: Array<Document_ЗаказПокупателя_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ТипЗаказа: Catalog_ТипыЗаказов | null | DeferredContent;
}
export interface Document_ЗаказПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПримечаниеНоменклатура: string | null;
    Производитель_Key: string | null;
    Поставщик: string | null;
    ЗаказОтправленПоставщику: boolean | null;
    СрокПоставкиВСтроке: string | null;
    ИдентификаторСтроки: string | null;
    Ячейка_Key: string | null;
    КлючСтрокиПоставщика: string | null;
    _ЛВГ_ЗаказССайта_Key: string | null;
    _ЛВГ_АвиаПеревозка: boolean | null;
    _ЛВГ_ПрайсВПути_Key: string | null;
    Guid_Перемещения: string | null;
    ПеремещениеВПути_Key: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    _ЛВГ_ЗаказССайта: Document_ЗаказПокупателяССайта_AlfaAvto1C_ru | null | DeferredContent;
    _ЛВГ_ПрайсВПути: Catalog__ЛВГ_ПрайсВПути | null | DeferredContent;
    ПеремещениеВПути: Document_ПеремещениеТоваров | null | DeferredContent;
}
export interface InformationRegister_ЗначенияСвойствОбъектов {
    Объект: string;
    Свойство_Key: string;
    Значение: string | null;
    Объект_Type: string;
    Значение_Type: string | null;
}
export interface Document_ЗаказПоставщику {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    СрокПоставки: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    УчитыватьКратность: boolean | null;
    ТипЗаказа_Key: string | null;
    _ЛВГ_СкладПолучатель_Key: string | null;
    _ЛВГ_СкладПрибытия_Key: string | null;
    Товары: Array<Document_ЗаказПоставщику_Товары_RowType>;
    РаспределениеЗаказа: Array<Document_ЗаказПоставщику_РаспределениеЗаказа_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ТипЗаказа: Catalog_ТипыЗаказов | null | DeferredContent;
    _ЛВГ_СкладПолучатель: Catalog_СкладыКомпании | null | DeferredContent;
    _ЛВГ_СкладПрибытия: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_ЗаказПоставщику_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Распределено: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    ПримечаниеНоменклатура: string | null;
    ПрайсЛист_Key: string | null;
    КлючСтрокиПоставщика: string | null;
    _ЛВГ_РегионПрайса: string | null;
    _ЛВГ_НазваниеПрайсЛиста: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
}
export interface Document_ЗаказПоставщику_РаспределениеЗаказа {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя: string | null;
    ЗаказОтправленПоставщику: boolean | null;
    ПрайсЛист_Key: string | null;
    КлючСтрокиПоставщика: string | null;
    СрокПоставкиВСтроке: string | null;
    _ЛВГ_ПодразделениеПолучатель_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    _ЛВГ_ПодразделениеПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_ЗаказПоставщикуНаАвтомобиль {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    СрокПоставки: string | null;
    СтатусАвтомобиля_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цвет_Key: string | null;
    ЦветКод: string | null;
    ТипСалона_Key: string | null;
    ВнешнийНомерЗаказа: string | null;
    ЦенаАвтомобиля: string | null;
    СтавкаНДСНаАвтомобиль_Key: string | null;
    СуммаНДСНаАвтомобиль: string | null;
    СуммаВсегоНаАвтомобиль: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобиль_Key: string | null;
    Опции: Array<Document_ЗаказПоставщикуНаАвтомобиль_Опции_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатусАвтомобиля: Catalog_СтатусыАвтомобилей | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Цвет: Catalog_Цвета | null | DeferredContent;
    ТипСалона: Catalog_ТипыСалона | null | DeferredContent;
    СтавкаНДСНаАвтомобиль: Catalog_СтавкиНДС | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Document_ЗаказПоставщикуНаАвтомобиль_Опции {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ЗакрытиеНакопительныхСумм {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ОчисткаСуммНакопления: boolean | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Накопления: Array<Document_ЗакрытиеНакопительныхСумм_Накопления_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ЗакрытиеНакопительныхСумм_Накопления {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    Карточка_Key: string | null;
    ПериодНакопления: string | null;
    Подразделение_Key: string | null;
    Документ: string | null;
    ДокументТип: string | null;
    ДокументПредставление: string | null;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    ЗакрыватьНераспределенныеЗаказыПокупателей: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ЗакрытиеЗаказовПоПодразделению: string | null;
    ЗакрытиеЗаказовПоОрганизации: boolean | null;
    _ЛВГ_ВидПриемки: string | null;
    Товары: Array<Document__ЛВГ_ЗаявкаНаПоступление_Товары_RowType>;
    РаспределениеТовара: Array<Document__ЛВГ_ЗаявкаНаПоступление_РаспределениеТовара_RowType>;
    ТюменскийТовар: Array<Document__ЛВГ_ЗаявкаНаПоступление_ТюменскийТовар_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    СпособРаспределения: number | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    КоличествоТюмени: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление_РаспределениеТовара {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    _ЛВГ_Склад_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЗаказПоставщика: Document_ЗаказПоставщику | null | DeferredContent;
    _ЛВГ_Склад: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление_ТюменскийТовар {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Document_ЗакрытиеПериода {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_Переоценка {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_Переоценка_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_Переоценка_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ЦенаСтарая: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ХозОперация_Key: string | null;
    КассаККМ_Key: string | null;
    ДатаПоследнегоДокумента: string | null;
    СуммаДокумента: string | null;
    ПолученоНал: string | null;
    ПолученоБезнал: string | null;
    ВозвратБезнал: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ВозвратНал: string | null;
    Товары: Array<Document_ЗакрытиеСмены_Товары_RowType>;
    Скидки: Array<Document_ЗакрытиеСмены_Скидки_RowType>;
    Контрагенты: Array<Document_ЗакрытиеСмены_Контрагенты_RowType>;
    Оплаты: Array<Document_ЗакрытиеСмены_Оплаты_RowType>;
    Свойства: Array<Document_ЗакрытиеСмены_Свойства_RowType>;
    Бонусы: Array<Document_ЗакрытиеСмены_Бонусы_RowType>;
    Возвраты: Array<Document_ЗакрытиеСмены_Возвраты_RowType>;
    ВозвратОплаты: Array<Document_ЗакрытиеСмены_ВозвратОплаты_RowType>;
    КодыМаркировки: Array<Document_ЗакрытиеСмены_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    КоличествоПродано: string | null;
    КоличествоВозврат: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    МестоРазмещения_Key: string | null;
    КоличествоЧеков: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтавкаНДС_Key: string | null;
    ПроцентСкидки: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    МестоРазмещения: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Скидки {
    Ref_Key: string;
    LineNumber: string;
    СкидкаНаценка_Key: string | null;
    Сумма: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    КоличествоЧеков: string | null;
    Карточка_Key: string | null;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Контрагенты {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Карточка_Key: string | null;
    ПлатежнаяКарта_Key: string | null;
    Сумма: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ПлатежнаяКарта: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Оплаты {
    Ref_Key: string;
    LineNumber: string;
    Касса_Key: string | null;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
    СуммаВозврат: string | null;
    КоличествоЧеков: string | null;
    СуммаОплата: string | null;
    СуммаВозвратОплата: string | null;
    КоличествоЧековОплата: string | null;
    Касса: Catalog_КассыККМ | null | DeferredContent;
    ТипОплаты: Catalog_ТипыОплат | null | DeferredContent;
    ТипПлатежнойКарты: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Свойства {
    Ref_Key: string;
    LineNumber: string;
    Касса_Key: string | null;
    Свойство: string | null;
    Сумма: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    КоличествоЧеков: string | null;
    Свойство_Type: string | null;
    Касса: Catalog_КассыККМ | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Бонусы {
    Ref_Key: string;
    LineNumber: string;
    БонуснаяКарта_Key: string | null;
    БонуснаяПрограмма_Key: string | null;
    КоличествоНачисленныхБонусов: string | null;
    КоличествоСписанныхБонусов: string | null;
    БонуснаяКарта: Catalog_Карточки | null | DeferredContent;
    БонуснаяПрограмма: Catalog_БонусныеПрограммы | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_Возвраты {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    МестоРазмещения_Key: string | null;
    КоличествоЧеков: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтавкаНДС_Key: string | null;
    ПроцентСкидки: string | null;
    ДатаРеализации: string | null;
    НомерФискальногоЧека: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    МестоРазмещения: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_ВозвратОплаты {
    Ref_Key: string;
    LineNumber: string;
    Касса_Key: string | null;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    СуммаОплата: string | null;
    КоличествоЧековОплата: string | null;
    Касса: Catalog_КассыККМ | null | DeferredContent;
    ТипОплаты: Catalog_ТипыОплат | null | DeferredContent;
    ТипПлатежнойКарты: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ЗакрытиеСмены_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ЗаменаВЗаказеПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    Менеджер_Key: string | null;
    Контрагент: string | null;
    Карточка_Key: string | null;
    ВидОплаты: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Замены: Array<Document_ЗаменаВЗаказеПокупателя_Замены_RowType>;
    ТоварыЗаменители: Array<Document_ЗаменаВЗаказеПокупателя_ТоварыЗаменители_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаменаВЗаказеПокупателя_Замены {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаменаВЗаказеПокупателя_ТоварыЗаменители {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface InformationRegister_Платежи {
    Компьютер_Key: string;
    Касса_Key: string;
    Оборудование_Key: string;
    Оператор: string;
    Фискализация: boolean;
    Статус: string;
    КодАвторизации: string;
    Параметр1: string;
    Параметр2: string;
    Параметр3: string;
    ДатаЧека: string;
    Сумма: string | null;
    НомерЧека: string | null;
    ВремяЧека: string | null;
    ФискальныйНомерПозиции: string | null;
    КодОшибки: string | null;
    ОписаниеОшибки: string | null;
    ЛогАвторизации: string | null;
    Компьютер: Catalog_Компьютеры | null | DeferredContent;
    Касса: Catalog_КассыККМ | null | DeferredContent;
    Оборудование: Catalog_Оборудование | null | DeferredContent;
}
export interface Document_ЗаявкаНаРемонт {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    ТипЦенРабот_Key: string | null;
    ВидРемонта_Key: string | null;
    Заказчик: string | null;
    КонтактнаяИнформация: string | null;
    Автомобиль: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ВидОплаты: string | null;
    Карточка_Key: string | null;
    МаркетинговаяПрограмма_Key: string | null;
    Цех_Key: string | null;
    Мастер_Key: string | null;
    Диспетчер_Key: string | null;
    ИсполнителиДляВсехРабот: boolean | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    СкидкаНаценкаРаботы_Key: string | null;
    ЗначениеСкидкиНаценкиРабот: string | null;
    СуммаСкидкиНаценкиРабот: string | null;
    СуммаДокумента: string | null;
    СуммаНоменклатурыДокумента: string | null;
    СуммаРаботДокумента: string | null;
    ВремяВыполненияРабот: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
    ПричинаОбращения: string | null;
    СервиснаяКампания_Key: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    НомерТелефона: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    ГосНомер: string | null;
    Пробег: string | null;
    АдресЭлектронойПочты: string | null;
    VIN: string | null;
    Состояние: string | null;
    ПричинаОтказа_Key: string | null;
    GUIDСайта: string | null;
    Товары: Array<Document_ЗаявкаНаРемонт_Товары_RowType>;
    Работы: Array<Document_ЗаявкаНаРемонт_Работы_RowType>;
    МатериалыЗаказчика: Array<Document_ЗаявкаНаРемонт_МатериалыЗаказчика_RowType>;
    Исполнители: Array<Document_ЗаявкаНаРемонт_Исполнители_RowType>;
    Планирование: Array<Document_ЗаявкаНаРемонт_Планирование_RowType>;
    ДокументОснование_Type: string | null;
    Заказчик_Type: string | null;
    Автомобиль_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
    ВидРемонта: Catalog_ВидыРемонта | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    МаркетинговаяПрограмма: Catalog_МаркетинговыеПрограммы | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    Мастер: Catalog_Сотрудники | null | DeferredContent;
    Диспетчер: Catalog_Сотрудники | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценкаРаботы: Catalog_ТипыСкидок | null | DeferredContent;
    СервиснаяКампания: Catalog_СервисныеКампании | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
    ПричинаОтказа: Catalog_ПричиныОтказаОтОбслуживания | null | DeferredContent;
}
export interface Document_ЗаявкаНаРемонт_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Поставщик: string | null;
    СрокПоставкиВСтроке: string | null;
    КлючСтрокиПоставщика: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаявкаНаРемонт_Работы {
    Ref_Key: string;
    LineNumber: string;
    Работа_Key: string | null;
    ИдентификаторРаботы: string | null;
    Количество: string | null;
    Нормочас_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Работа: Catalog_Автоработы | null | DeferredContent;
    Нормочас: Catalog_Нормочасы | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ЗаявкаНаРемонт_МатериалыЗаказчика {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ЗаявкаНаРемонт_Исполнители {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторРаботы: string | null;
    Исполнитель_Key: string | null;
    Цех_Key: string | null;
    Процент: string | null;
    Исполнитель: Catalog_Сотрудники | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
}
export interface Document_ЗаявкаНаРемонт_Планирование {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    РабочееМесто_Key: string | null;
    Исполнитель_Key: string | null;
    НачалоВыполнения: string | null;
    ОкончаниеВыполнения: string | null;
    Продолжительность: string | null;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
    РабочееМесто: Catalog_Цеха | null | DeferredContent;
    Исполнитель: Catalog_Сотрудники | null | DeferredContent;
}
export interface Document_ИзвлечениеТоваровИзПроизводства {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДокументОснование_Key: string | null;
    СкладКомпании_Key: string | null;
    Цех_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ИзвлечениеТоваровИзПроизводства_Товары_RowType>;
    КодыМаркировки: Array<Document_ИзвлечениеТоваровИзПроизводства_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
}
export interface Document_ИзвлечениеТоваровИзПроизводства_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ИзвлечениеТоваровИзПроизводства_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ИзменениеАссортиментаПодразделения {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаВводаВАссортимент: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ИзменениеАссортиментаПодразделения_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
}
export interface Document_ИзменениеАссортиментаПодразделения_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Цена: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СтавкаНДС_Key: string | null;
    БазовыйАссортимент: boolean | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ИзменениеЦен {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    РасчетЦенОт: string | null;
    БазовыйТипЦен_Key: string | null;
    ДокументОснование: string | null;
    Поставщик_Key: string | null;
    СкладКомпании_Key: string | null;
    ПроцентНаценки: string | null;
    ОкруглятьДо: string | null;
    ПроцентНаценкиИзНоменклатуры: boolean | null;
    ПрайсЛистКонтрагента_Key: string | null;
    ДатаНачалаДействия: string | null;
    ПодразделениеКомпанииПолучатель_Key: string | null;
    БазовоеПодразделение_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Партия: string | null;
    Товары: Array<Document_ИзменениеЦен_Товары_RowType>;
    ПрайсЛисты: Array<Document_ИзменениеЦен_ПрайсЛисты_RowType>;
    ДокументОснование_Type: string | null;
    Партия_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    БазовыйТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Поставщик: Catalog_Контрагенты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ПрайсЛистКонтрагента: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    ПодразделениеКомпанииПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
    БазовоеПодразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_ИзменениеЦен_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ЦенаБазовая: string | null;
    ПроцентНаценки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    БазоваяЕдиницаИзмерения_Key: string | null;
    СуммаНаценки: string | null;
    _ЦенаМинимальная: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    БазоваяЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
}
export interface Document_ИзменениеЦен_ПрайсЛисты {
    Ref_Key: string;
    LineNumber: string;
    ПрайсЛист_Key: string | null;
    ТегПозиции: string | null;
    Производитель_Key: string | null;
    Скидка: string | null;
    Наценка: string | null;
    ОкруглятьДо: string | null;
    АлгоритмРасчетаЦены: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface Document_ИзменениеЦенАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    РасчетЦенОт: string | null;
    БазовыйТипЦен_Key: string | null;
    ДокументОснование: string | null;
    ПроцентНаценки: string | null;
    ОкруглятьДо: string | null;
    СкладКомпании_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДатаНачалаДействия: string | null;
    Автомобили: Array<Document_ИзменениеЦенАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    БазовыйТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_ИзменениеЦенАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль: string | null;
    ВариантКомплектации_Key: string | null;
    ЦенаБазовая: string | null;
    ПроцентНаценки: string | null;
    Цена: string | null;
    СуммаНаценки: string | null;
    Автомобиль_Type: string | null;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface Document_Инвентаризация {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    СтатьяСписанияОбнаруженнойНедостачиТМЦ_Key: string | null;
    СтатьяОприходованияОбнаруженныхИзлишковТМЦ_Key: string | null;
    ДокументОснование_Key: string | null;
    КурсВалютыУпр: string | null;
    Основание: string | null;
    РежимКорректировкиКоличества: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_Инвентаризация_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяСписанияОбнаруженнойНедостачиТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяОприходованияОбнаруженныхИзлишковТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    ДокументОснование: Document_ИнвентаризацияОрдерногоСклада | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_Инвентаризация_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    КоличествоКнижн: string | null;
    КоличествоФакт: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ЦенаОтпускная: string | null;
    СуммаКнижн: string | null;
    СуммаФакт: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    НомерЛиста: number | null;
    СуммаОтпускнаяКнижн: string | null;
    СуммаОтпускнаяФакт: string | null;
    СуммаОтпускная: string | null;
    ГТД_Key: string | null;
    ГТДИзлишков_Key: string | null;
    Ячейка_Key: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ГТДИзлишков: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ИнвентаризацияАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    СтатьяСписанияОбнаруженнойНедостачиТМЦ_Key: string | null;
    СтатьяОприходованияОбнаруженныхИзлишковТМЦ_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ИнвентаризацияАвтомобилей_Автомобили_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяСписанияОбнаруженнойНедостачиТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяОприходованияОбнаруженныхИзлишковТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_ИнвентаризацияАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    КоличествоУчет: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаУчет: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface InformationRegister_РежимыРаботыПользователей {
    Пользователь_Key: string;
    НомерСоединения: string;
    Режим: number;
    Отключение: boolean | null;
    ОсталосьПредупреждений: string | null;
    Конец: string | null;
    Предупреждение: string | null;
    Начало: string | null;
    Текст: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_ИнвентаризацияОрдерногоСклада {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    Основание: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ИнвентаризацияОрдерногоСклада_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ИнвентаризацияОрдерногоСклада_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоУчет: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_ШтрихКод: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_Инкассация {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КассаККМ_Key: string | null;
    ХозОперация_Key: string | null;
    НомерЧека: string | null;
    ДатаФР: string | null;
    НомерДокумента: string | null;
    НомерСмены: string | null;
    Инкассатор_Key: string | null;
    ДоговорВзаиморасчетовИнкассатор_Key: string | null;
    ПлатежнаяСистема_Key: string | null;
    ДоговорВзаиморасчетовПлатежнаяСистема_Key: string | null;
    СуммаДокумента: string | null;
    СуммаНал: string | null;
    СуммаБезналПолучено: string | null;
    СуммаБезналВозврат: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Оплаты: Array<Document_Инкассация_Оплаты_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Инкассатор: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетовИнкассатор: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ПлатежнаяСистема: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетовПлатежнаяСистема: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_Инкассация_Оплаты {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты_Key: string | null;
    Сумма: string | null;
    СуммаВозврат: string | null;
    ТипОплаты: Catalog_ТипыОплат | null | DeferredContent;
}
export interface InformationRegister_ИсторияКомандМобильногоПриложения {
    Period: string;
    Источник_Key: string;
    Пользователь_Key: string;
    Команда_Key: string;
    Объект: string | null;
    Объект_Type: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    Команда: Catalog_КомандыМобильногоПриложения | null | DeferredContent;
}
export interface Document_КассовыйЧекКоррекции {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Организация_Key: string | null;
    КассаККМ_Key: string | null;
    СуммаДокумента: string | null;
    ТипРасчета: string | null;
    ТипКоррекции: number | null;
    Автор_Key: string | null;
    Комментарий: string | null;
    НомерЧекаККМ: string | null;
    Предписание: string | null;
    ПробитЧек: boolean | null;
    ОснованиеДляКоррекции: string | null;
    ДатаДокументаОснования: string | null;
    НомерДокументаОснования: string | null;
    ПодключаемоеОборудование_Key: string | null;
    ПредставлениеОснования: string | null;
    СистемаНалогообложения: string | null;
    СуммаБезНДС: string | null;
    СуммаНДС0: string | null;
    СуммаНДС10: string | null;
    СуммаНДС18: string | null;
    СуммаНДС110: string | null;
    СуммаНДС118: string | null;
    ХозОперация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    НомерСмены: string | null;
    ДатаФР: string | null;
    НомерДокумента: string | null;
    Оплата: Array<Document_КассовыйЧекКоррекции_Оплата_RowType>;
    Организация: Catalog_Организации | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ПодключаемоеОборудование: Catalog_Оборудование | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_КассовыйЧекКоррекции_Оплата {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты: string | null;
    Сумма: string | null;
}
export interface Document_Комплектация {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    КомплектацияПоСебестоимости: boolean | null;
    СуммаДокумента: string | null;
    Комплект_Key: string | null;
    ЦенаКомплекта: string | null;
    КоличествоКомплектов: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ХарактеристикаКомплекта_Key: string | null;
    ЦенаКомплектаРозничная: string | null;
    Проект_Key: string | null;
    КомплектЕдиницаИзмерения_Key: string | null;
    Цех_Key: string | null;
    ДокументОснование_Key: string | null;
    ПутьКФайлуОбмена: string | null;
    Ячейка_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    СписаниеПоТЧ: boolean | null;
    Товары: Array<Document_Комплектация_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Комплект: Catalog_Номенклатура | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ХарактеристикаКомплекта: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    КомплектЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_Комплектация_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_Корректировка {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ДвиженияКорректировки: Array<Document_Корректировка_ДвиженияКорректировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_Корректировка_ДвиженияКорректировки {
    Ref_Key: string;
    LineNumber: string;
    ИмяРегистра: string | null;
    Представление: string | null;
    Использование: boolean | null;
}
export interface Document_ПоступлениеДопРасходов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    КурсВалютыУпр: string | null;
    ВхДокДата: string | null;
    ВхДокНомер: string | null;
    КонтрольОстаткаПартии: boolean | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПоступлениеДопРасходов_Товары_RowType>;
    ДокументыОснования: Array<Document_ПоступлениеДопРасходов_ДокументыОснования_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ПоступлениеДопРасходов_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ПоступлениеДопРасходов_ДокументыОснования {
    Ref_Key: string;
    LineNumber: string;
    ДокументОснование: string | null;
    ДокументОснование_Type: string | null;
}
export interface Document_КорректировкаБонусов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БонуснаяПрограмма_Key: string | null;
    ДокументОснование_Key: string | null;
    ХозОперация_Key: string | null;
    БонусыКНачислению: Array<Document_КорректировкаБонусов_БонусыКНачислению_RowType>;
    БонусыКСписанию: Array<Document_КорректировкаБонусов_БонусыКСписанию_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    БонуснаяПрограмма: Catalog_БонусныеПрограммы | null | DeferredContent;
    ДокументОснование: Document_КорректировкаБонусов | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_КорректировкаБонусов_БонусыКНачислению {
    Ref_Key: string;
    LineNumber: string;
    Карточка_Key: string | null;
    ДатаСписания: string | null;
    Количество: string | null;
    КоличествоКНачислению: string | null;
    Карточка: Catalog_Карточки | null | DeferredContent;
}
export interface Document_КорректировкаБонусов_БонусыКСписанию {
    Ref_Key: string;
    LineNumber: string;
    Карточка_Key: string | null;
    ДатаСписания: string | null;
    Количество: string | null;
    КоличествоКНачислению: string | null;
    Карточка: Catalog_Карточки | null | DeferredContent;
}
export interface Document_КорректировкаДолга {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДокументОснование: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    СуммаДокументаПриход: string | null;
    СуммаДокументаРасход: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СтатьяДохода_Key: string | null;
    СтатьяРасхода_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Состав: Array<Document_КорректировкаДолга_Состав_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяДохода: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяРасхода: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_КорректировкаДолга_Состав {
    Ref_Key: string;
    LineNumber: string;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Сделка: string | null;
    УвеличениеДолга: string | null;
    УменьшениеДолга: string | null;
    Сделка_Type: string | null;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_КорректировкаЗаказаПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Контрагент: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    Карточка_Key: string | null;
    ВидОплаты: string | null;
    КурсВалютыУпр: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Товары: Array<Document_КорректировкаЗаказаПокупателя_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_КорректировкаЗаказаПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_ТелефонныйЗвонок {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    АбонентКакСвязаться: string | null;
    АбонентКонтакт: string | null;
    АбонентПредставление: string | null;
    Автор_Key: string | null;
    Важность: string | null;
    ВзаимодействиеОснование: string | null;
    Входящий: boolean | null;
    Комментарий: string | null;
    Описание: string | null;
    Ответственный_Key: string | null;
    Предмет: string | null;
    Рассмотрено: boolean | null;
    РассмотретьПосле: string | null;
    сфпCoMagicID: string | null;
    сфпДлительностьЗвонка: string | null;
    сфпИдентификаторЗаписи: string | null;
    сфпИдентификаторЗвонка: string | null;
    сфпСостояниеЗвонка: string | null;
    Тема: string | null;
    ХозОперация_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    АбонентКонтакт_Type: string | null;
    ВзаимодействиеОснование_Type: string | null;
    Предмет_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Ответственный: Catalog_Пользователи | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_КорректировкаПоступленияАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Сделка_Key: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СкладКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Карточка_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    Проект_Key: string | null;
    ВидОплаты: string | null;
    СуммаДокумента: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    Автомобили: Array<Document_КорректировкаПоступленияАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Сделка: Document_ПоступлениеАвтомобилей | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_КорректировкаПоступленияАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПоДокументуПоступления: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуПоступления_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуПоступления: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуПоступления: string | null;
    ГТД_Key: string | null;
    ГТДПоДокументуПоступления_Key: string | null;
    VIN: string | null;
    СуммаРазница: string | null;
    СуммаНДСРазница: string | null;
    СуммаВсегоРазница: string | null;
    ИзДокументаОснования: boolean | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаНДСДоКорректировки: string | null;
    Количество: string | null;
    КоличествоПоДокументуПоступления: string | null;
    КоличествоРазница: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоДокументуПоступления: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ГТДПоДокументуПоступления: Catalog_ГТД | null | DeferredContent;
}
export interface Document_КорректировкаРеализации {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Сделка: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СкладКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Карточка_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    Проект_Key: string | null;
    ВидОплаты: string | null;
    СуммаДокумента: string | null;
    СуммаНоменклатурыДокумента: string | null;
    СуммаРаботДокумента: string | null;
    Автомобиль_Key: string | null;
    ТипЦенРабот_Key: string | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Товары: Array<Document_КорректировкаРеализации_Товары_RowType>;
    Работы: Array<Document_КорректировкаРеализации_Работы_RowType>;
    КодыМаркировки: Array<Document_КорректировкаРеализации_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Сделка_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
}
export interface Document_КорректировкаРеализации_Товары {
    Ref_Key: string;
    LineNumber: string;
    ПоДокументуРеализации: boolean | null;
    Подтверждение: boolean | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоДоКорректировки: string | null;
    КоличествоРазница: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияПоДокументуРеализации_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоДокументуРеализации: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаНДСДоКорректировки: string | null;
    СуммаНДСРазница: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаВсегоРазница: string | null;
    Источник: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЕдиницаИзмеренияПоДокументуРеализации: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоДокументуРеализации: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_КорректировкаРеализации_Работы {
    Ref_Key: string;
    LineNumber: string;
    ПоДокументуРеализации: boolean | null;
    Подтверждение: boolean | null;
    Работа_Key: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоДоКорректировки: string | null;
    КоличествоРазница: string | null;
    Нормочас_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоДокументуРеализации: string | null;
    КоэффициентРазница: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаНДСДоКорректировки: string | null;
    СуммаНДСРазница: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаВсегоРазница: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Работа: Catalog_Автоработы | null | DeferredContent;
    Нормочас: Catalog_Нормочасы | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СтавкаНДСПоДокументуРеализации: Catalog_СтавкиНДС | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_КорректировкаРеализации_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
    Возврат: boolean | null;
}
export interface Document_НазначениеСкидокШапки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаНачалаДействия: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Скидки: Array<Document_НазначениеСкидокШапки_Скидки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_НазначениеСкидокШапки_Скидки {
    Ref_Key: string;
    LineNumber: string;
    Скидка_Key: string | null;
    ФлагВытеснения: boolean | null;
    ЗначениеСкидки: string | null;
    Свойство: string | null;
    СуммаЧека: string | null;
    ДисконтнаяКарта_Key: string | null;
    СуммаНакопления: string | null;
    НачВремя: string | null;
    КонВремя: string | null;
    ДниНедели: string | null;
    ВидПрайсЛистаПодарка_Key: string | null;
    МаксимальнаяСуммаПодарка: string | null;
    СкладКомпании_Key: string | null;
    ИдентификаторСкидки: string | null;
    СкидкаНаТовары: boolean | null;
    СкидкаНаРаботы: boolean | null;
    Свойство_Type: string | null;
    Скидка: Catalog_ТипыСкидок | null | DeferredContent;
    ДисконтнаяКарта: Catalog_Карточки | null | DeferredContent;
    ВидПрайсЛистаПодарка: Catalog_ВидыПрайсЛистов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_НачислениеЗарплаты {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    КоличествоРабочихДней: string | null;
    ДатаНачала: string | null;
    ДатаКонца: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ОкруглятьНачислениеДо: number | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Сотрудники: Array<Document_НачислениеЗарплаты_Сотрудники_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяДоходовИРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_НачислениеЗарплаты_Сотрудники {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    Должность_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    НачислениеУдержание_Key: string | null;
    БазоваяСумма: string | null;
    Отработано: string | null;
    Сумма: string | null;
    ОснованиеНачисления: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Должность: Catalog_Должности | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ОбслуживаниеАктива {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Актив_Key: string | null;
    ТипОбслуживания_Key: string | null;
    СтатьяРасходов_Key: string | null;
    СтатьяДоходов_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    СкладКомпании_Key: string | null;
    ПодразделениеОказывающееУслугу_Key: string | null;
    СтоимостьСтороннихУслуг: string | null;
    СтоимостьСобственныхУслуг: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    СтатьяДоходовПоОприходованнымЦенностям_Key: string | null;
    ТипЦен_Key: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ОбслуживаниеАктива_Товары_RowType>;
    ОприходованныеЦенности: Array<Document_ОбслуживаниеАктива_ОприходованныеЦенности_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Актив: Catalog_ПрочиеАктивы | null | DeferredContent;
    ТипОбслуживания: Catalog_ТипыОбслуживания | null | DeferredContent;
    СтатьяРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    СтатьяДоходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ПодразделениеОказывающееУслугу: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДоходовПоОприходованнымЦенностям: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ОбслуживаниеАктива_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ОбслуживаниеАктива_ОприходованныеЦенности {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    КоличествоБазовое: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_Опрос {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ОпрашиваемоеЛицо: string | null;
    ОпросЗавершен: boolean | null;
    Отказ: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    ТиповаяАнкета_Key: string | null;
    ХозОперация_Key: string | null;
    Вопросы: Array<Document_Опрос_Вопросы_RowType>;
    СоставнойОтвет: Array<Document_Опрос_СоставнойОтвет_RowType>;
    ДокументОснование_Type: string | null;
    ОпрашиваемоеЛицо_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ТиповаяАнкета: Catalog_ТиповыеАнкеты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_Опрос_Вопросы {
    Ref_Key: string;
    LineNumber: string;
    Вопрос_Key: string | null;
    Ответ: string | null;
    ТиповойОтвет: string | null;
    Раздел_Key: string | null;
    ТиповойОтвет_Type: string | null;
    Раздел: Catalog_РазделыАнкеты | null | DeferredContent;
}
export interface Document_Опрос_СоставнойОтвет {
    Ref_Key: string;
    LineNumber: string;
    ВопросВладелец_Key: string | null;
    Вопрос_Key: string | null;
    Ответ: string | null;
    ТиповойОтвет: string | null;
    НомерСтрокиВТаблице: string | null;
    ТиповойОтвет_Type: string | null;
}
export interface Document_ОтчетКомиссионераЗаАвтомобили {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    РегламентированныйУчет: boolean | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    СуммаВознаграждения: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ОтчетКомиссионераЗаАвтомобили_Автомобили_RowType>;
    Товары: Array<Document_ОтчетКомиссионераЗаАвтомобили_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ОтчетКомиссионераЗаАвтомобили_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Вознаграждение: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_ОтчетКомиссионераЗаАвтомобили_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Вознаграждение: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентов {
    ПрайсЛист_Key: string;
    Номенклатура_Key: string;
    АртикулДляПоиска: string;
    Производитель_Key: string;
    ДатаЗаписи: string;
    КодПредложения: string;
    Наименование: string | null;
    НаименованиеИностранное: string | null;
    Цена: string | null;
    Количество: string | null;
    СрокПоставкиМаксимальный: string | null;
    СнятаСПроизводства: boolean | null;
    ЗапретПродажи: boolean | null;
    ЗапретЗакупки: boolean | null;
    КратностьПоставок: string | null;
    КлючСтрокиПоставщика: string | null;
    ТегПозиции: string | null;
    Валюта_Key: string | null;
    Вес: string | null;
    Объем: string | null;
    ЕдиницаИзмерения_Key: string | null;
    СрокПоставкиМинимальный: string | null;
    СрокПоставки: string | null;
    Контрагент_Key: string | null;
    Артикул: string | null;
    ПроизводительВПрайсЛисте: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
    Валюта: Catalog_Валюты | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_ОтчетКомитенту {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    СуммаВознаграждения: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ОтчетКомитенту_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ОтчетКомитенту_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПродажи: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Вознаграждение: string | null;
    ДокументПоступления: string | null;
    ДокументРеализации_Key: string | null;
    ГТД_Key: string | null;
    ДокументПоступления_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ДокументРеализации: Document_РеализацияТоваров | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ОтчетКомитентуЗаАвтомобили {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    СуммаВознаграждения: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ОтчетКомитентуЗаАвтомобили_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ОтчетКомитентуЗаАвтомобили_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПродажи: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Вознаграждение: string | null;
    ДокументПоступления: string | null;
    ДокументПоступления_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_Перемаркировка {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Статус: string | null;
    ПричинаПеремаркировки: string | null;
    Товары: Array<Document_Перемаркировка_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_Перемаркировка_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    КодТНВЭД_Key: string | null;
    НоменклатураНовая_Key: string | null;
    ХарактеристикаНоменклатурыНовая_Key: string | null;
    КодМаркировкиНовый: string | null;
    Оплачен: string | null;
    ДатаПеремаркировки: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответствия: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    КодТНВЭД: Catalog_КлассификаторТНВЭД | null | DeferredContent;
    НоменклатураНовая: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатурыНовая: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ПеремещениеАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    СкладКомпании: string | null;
    СкладПолучатель: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДокументОснование: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ПеремещениеАвтомобилей_Автомобили_RowType>;
    СкладКомпании_Type: string | null;
    СкладПолучатель_Type: string | null;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
}
export interface Document_ПеремещениеАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ГТД_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ПеремещениеАктивов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    ПодразделениеПолучатель_Key: string | null;
    МОЛ_Key: string | null;
    МОЛПолучатель_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Активы: Array<Document_ПеремещениеАктивов_Активы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПодразделениеПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
    МОЛ: Catalog_Сотрудники | null | DeferredContent;
    МОЛПолучатель: Catalog_Сотрудники | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПеремещениеАктивов_Активы {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Количество: string | null;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
}
export interface Document_ПеремещениеДенежныхСредств {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    КассаКомпании: string | null;
    КассаКомпанииПолучатель: string | null;
    СуммаДокумента: string | null;
    СтатьяДДС_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДокументОснование_Key: string | null;
    КассаКомпании_Type: string | null;
    КассаКомпанииПолучатель_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_ПриходныйКассовыйОрдер | null | DeferredContent;
}
export interface Document_ПеремещениеНезавершенногоПроизводства {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СуммаДокумента: string | null;
    ДокументОснование_Key: string | null;
    Цех_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЦехПолучатель_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПеремещениеНезавершенногоПроизводства_Товары_RowType>;
    КодыМаркировки: Array<Document_ПеремещениеНезавершенногоПроизводства_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    ЦехПолучатель: Catalog_Цеха | null | DeferredContent;
}
export interface Document_ПеремещениеНезавершенногоПроизводства_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ПеремещениеНезавершенногоПроизводства_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ПеремещениеРезервов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    Контрагент: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    КорректировкаЗаказа: boolean | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПеремещениеРезервов_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПеремещениеРезервов_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    МестоРазмещения_Key: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    МестоРазмещения: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ПеремещениеТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    СкладКомпании: string | null;
    СкладПолучатель: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    ЗакрытиеЗаказовПоПодразделению: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    _ЛВГ_ВидПриемки: string | null;
    РежимПереносаЗаказов: boolean | null;
    _ЛВГ_РезервыСозданы: boolean | null;
    Товары: Array<Document_ПеремещениеТоваров_Товары_RowType>;
    РаспределениеТовара: Array<Document_ПеремещениеТоваров_РаспределениеТовара_RowType>;
    СкладКомпании_Type: string | null;
    СкладПолучатель_Type: string | null;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ПеремещениеТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Партия: string | null;
    ПроцентНаценки: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ЯчейкаОтправитель_Key: string | null;
    ЯчейкаПолучатель_Key: string | null;
    СпособРаспределения: number | null;
    _ЛВГ_ТекстЗаказ: string | null;
    _ЛВГ_ВладелецПартии: string | null;
    Партия_Type: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ЯчейкаОтправитель: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЯчейкаПолучатель: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ПеремещениеТоваров_РаспределениеТовара {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЗаказПоставщика: Document_ЗаказВнутренний | null | DeferredContent;
}
export interface Document_ПеремещениеТоваровВПроизводство {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ЗакрыватьЗаказыТолькоПоДанномуЗаказНаряду: boolean | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДокументОснование_Key: string | null;
    СкладКомпании_Key: string | null;
    Цех_Key: string | null;
    ЗакрытиеЗаказовПоПодразделению: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПеремещениеТоваровВПроизводство_Товары_RowType>;
    КодыМаркировки: Array<Document_ПеремещениеТоваровВПроизводство_КодыМаркировки_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаряд | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
}
export interface Document_ПеремещениеТоваровВПроизводство_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ПеремещениеТоваровВПроизводство_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ПереоценкаАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ПереоценкаАвтомобилей_Автомобили_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПереоценкаАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    ЦенаСтарая: string | null;
    Сумма: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Document_ПереоценкаВалютныхСредств {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    СуммаДокумента: string | null;
    СтатьяДДС_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсовыеРазницыВзаиморасчетыКомпании: boolean | null;
    КурсовыеРазницыДенежныеСредстваКомпании: boolean | null;
    СуммовыеРазницы: boolean | null;
    КурсовыеРазницыКассыККМ: boolean | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ТолькоПоЗакрытымСделкам: boolean | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
}
export interface Document_ПереразмещениеАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ПереразмещениеАвтомобилей_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПереразмещениеАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Ячейка_Key: string | null;
    ЯчейкаНовая_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЯчейкаНовая: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ПересортицаТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СтатьяПричиныПересортицы: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПересортицаТоваров_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ПересортицаТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    НоменклатураРасход_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияРасход_Key: string | null;
    Количество: string | null;
    КоличествоРасход: string | null;
    Коэффициент: string | null;
    КоэффициентРасход: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ХарактеристикаНоменклатурыРасход_Key: string | null;
    ЦенаРозничнаяРасход: string | null;
    СуммаРозничнаяРасход: string | null;
    ПонижениеСортности: boolean | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ГТДРасход_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    Ячейка_Key: string | null;
    ЯчейкаРасход_Key: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    НоменклатураРасход: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ЕдиницаИзмеренияРасход: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ХарактеристикаНоменклатурыРасход: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ГТДРасход: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЯчейкаРасход: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_ПланПоступленияДС {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументОснование: string | null;
    СтруктурнаяЕдиница: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    КурсДокумента: string | null;
    Назначение: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    СпособПоследнегоЗаполнения: number | null;
    СтатьяДДС_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Платежи: Array<Document_ПланПоступленияДС_Платежи_RowType>;
    ДокументОснование_Type: string | null;
    СтруктурнаяЕдиница_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СтатьяДДС: Catalog_СтатьиДДС | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПланПоступленияДС_Платежи {
    Ref_Key: string;
    LineNumber: string;
    ДатаПлатежа: string | null;
    Описание: string | null;
    Сумма: string | null;
}
export interface Document_ПланФакт {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ВидПлана_Key: string | null;
    ОбъектПланирования: string | null;
    ДатаНачала: string | null;
    ДатаКонца: string | null;
    ДокументОснование_Key: string | null;
    Комментарий: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Показатели: Array<Document_ПланФакт_Показатели_RowType>;
    ПараметрыПлана: Array<Document_ПланФакт_ПараметрыПлана_RowType>;
    ОбъектПланирования_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВидПлана: Catalog_ВидыПлановКомпании | null | DeferredContent;
    ДокументОснование: Document_ПланФакт | null | DeferredContent;
}
export interface Document_ПланФакт_Показатели {
    Ref_Key: string;
    LineNumber: string;
    ВидАналитикиПланирования1: string | null;
    ВидАналитикиПланирования2: string | null;
    ПоказательПлана1: string | null;
    ПоказательПлана2: string | null;
    ПоказательПлана3: string | null;
    ВидАналитикиПланирования1_Type: string | null;
    ВидАналитикиПланирования2_Type: string | null;
}
export interface Document_ПланФакт_ПараметрыПлана {
    Ref_Key: string;
    LineNumber: string;
    ВидПараметра_Key: string | null;
    ЗначениеПараметра: string | null;
    ЗначениеПараметра_Type: string | null;
}
export interface Document_ПлатежноеПоручение {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ВидПлатежа: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументОснование: string | null;
    ИННПлательщика: string | null;
    ИННПолучателя: string | null;
    КодБК: string | null;
    КодОКТМО: string | null;
    КодУИН: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    КПППлательщика: string | null;
    КПППолучателя: string | null;
    КурсДокумента: string | null;
    НазначениеПлатежа: string | null;
    Организация_Key: string | null;
    ОчередностьПлатежа: number | null;
    ПеречислениеНалога: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательДаты: string | null;
    ПоказательНомера: string | null;
    ПоказательОснования: string | null;
    ПоказательПериода: string | null;
    ПоказательТипа: string | null;
    СтавкаНДС_Key: string | null;
    СтатусСоставителя: string | null;
    СуммаДокумента: string | null;
    СуммаНДС: string | null;
    СчетКонтрагента_Key: string | null;
    СчетОрганизации_Key: string | null;
    ТекстПлательщика: string | null;
    ТекстПолучателя: string | null;
    ХозОперация_Key: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    КодВидаДохода: string | null;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СчетКонтрагента: Catalog_БанковскиеСчета | null | DeferredContent;
    СчетОрганизации: Catalog_БанковскиеСчета | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ПоступлениеАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    СтатусАвтомобиля_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ПоступлениеАвтомобилей_Автомобили_RowType>;
    Опции: Array<Document_ПоступлениеАвтомобилей_Опции_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатусАвтомобиля: Catalog_СтатусыАвтомобилей | null | DeferredContent;
}
export interface Document_ПоступлениеАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ГТД_Key: string | null;
    АвтомобильБезЗаказа: boolean | null;
    ЗаказНаАвтомобиль_Key: string | null;
    АвтомобильБУ: boolean | null;
    VIN: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ЗаказНаАвтомобиль: Document_ЗаказПоставщикуНаАвтомобиль | null | DeferredContent;
}
export interface Document_ПоступлениеАвтомобилей_Опции {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface InformationRegister_СостоянияРассылокОтчетов {
    Рассылка_Key: string;
    ПоследнийЗапуск: string | null;
    Выполнена: boolean | null;
    СОшибками: boolean | null;
    Рассылка: Catalog_РассылкиОтчетов | null | DeferredContent;
}
export interface Document_ПоступлениеТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    ЗакрыватьНераспределенныеЗаказыПокупателей: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ЗакрытиеЗаказовПоПодразделению: string | null;
    ЗакрытиеЗаказовПоОрганизации: boolean | null;
    _ЛВГ_ВидПриемки: string | null;
    Товары: Array<Document_ПоступлениеТоваров_Товары_RowType>;
    РаспределениеТовара: Array<Document_ПоступлениеТоваров_РаспределениеТовара_RowType>;
    ТюменскийТовар: Array<Document_ПоступлениеТоваров_ТюменскийТовар_RowType>;
    КодыМаркировки: Array<Document_ПоступлениеТоваров_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_ПоступлениеТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    СпособРаспределения: number | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    КоличествоТюмени: string | null;
    ИдентификаторТовара: string | null;
    ПодразделениеКомпании_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document_ПоступлениеТоваров_РаспределениеТовара {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЗаказПоставщика: Document_ЗаказПоставщику | null | DeferredContent;
}
export interface Document_ПоступлениеТоваров_ТюменскийТовар {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Document_ПоступлениеТоваров_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
    Подтверждено: boolean | null;
}
export interface Document_ПриходныйСкладскойОрдер {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВладелецТовара: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_ПриходныйСкладскойОрдер_Товары_RowType>;
    ВладелецТовара_Type: string | null;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПриходныйСкладскойОрдер_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_СостоянияКодовМаркировки {
    Period: string;
    ДокументОснование: string;
    Организация_Key: string;
    Номенклатура_Key: string;
    ХарактеристикаНоменклатуры_Key: string;
    GTIN: string;
    СерийныйНомер: string;
    Состояние: string | null;
    УдалитьДатаПечати: string | null;
    КодМаркировки: string | null;
    ДокументОснование_Type: string;
    Организация: Catalog_Организации | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_ПриходныйСкладскойОрдерНаАвтомобили {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВладелецТовара_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_ПриходныйСкладскойОрдерНаАвтомобили_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВладелецТовара: Catalog_Контрагенты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_ПриходныйСкладскойОрдерНаАвтомобили_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Ячейка_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_РабочийЛист {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автомобиль_Key: string | null;
    Автор_Key: string | null;
    Альтернативы_Key: string | null;
    АнализОтказа: string | null;
    ВалютаДокумента_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ВидКонтакта: string | null;
    ВидОплаты: string | null;
    Возраст_Key: string | null;
    ДокументОснование_Key: string | null;
    ДополнительноеОборудование: boolean | null;
    ГодВыпускаТрейдИн: string | null;
    КАСКО: boolean | null;
    КоличествоАвтомобилей: number | null;
    Комментарий: string | null;
    КомуПокупает: string | null;
    Контрагент: string | null;
    КурсВалютыУпр: string | null;
    КурсДокумента: string | null;
    Интерьер_Key: string | null;
    Маржа: string | null;
    Менеджер_Key: string | null;
    РуководительМенеджера_Key: string | null;
    Модель_Key: string | null;
    МодельТрейдИн_Key: string | null;
    УдалитьНаименованиеКлиента: string | null;
    Организация_Key: string | null;
    ОСАГО: boolean | null;
    ОсновноеВозражение_Key: string | null;
    ОфертаТрейдИн: string | null;
    ПодразделениеКомпании_Key: string | null;
    Пол: string | null;
    ПредполагаемыйСрок: string | null;
    ПредпочтенияПоКоробкеПередач_Key: string | null;
    ПредпочтенияПоЦветам: string | null;
    ПредыдущийАвтомобиль_Key: string | null;
    ПричинаОтказа_Key: string | null;
    ПробегТрейдИн: string | null;
    Проект_Key: string | null;
    ПрочиеУслуги: string | null;
    Реклама_Key: string | null;
    СКемПришел: string | null;
    Статус_Key: string | null;
    СуммаДокумента: string | null;
    СуммаЗакупки: string | null;
    СуммаПродажи: string | null;
    ТипЦен_Key: string | null;
    ТипЦенЗакупки_Key: string | null;
    ТрейдИн: boolean | null;
    ХозОперация_Key: string | null;
    Цвет_Key: string | null;
    ЮридическоеЛицо: boolean | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    НомерТелефона: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    КонтактноеЛицо: string | null;
    ВидПервичногоКонтакта: string | null;
    Опции: Array<Document_РабочийЛист_Опции_RowType>;
    ДругиеВарианты: Array<Document_РабочийЛист_ДругиеВарианты_RowType>;
    Возражения: Array<Document_РабочийЛист_Возражения_RowType>;
    Пользователи: Array<Document_РабочийЛист_Пользователи_RowType>;
    Контрагент_Type: string | null;
    КонтактноеЛицо_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Альтернативы: Catalog_Модели | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Возраст: Catalog_ВозрастныеГруппы | null | DeferredContent;
    ДокументОснование: Document_Событие | null | DeferredContent;
    Интерьер: Catalog_ТипыСалона | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    РуководительМенеджера: Catalog_Сотрудники | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    МодельТрейдИн: Catalog_Модели | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ОсновноеВозражение: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПредпочтенияПоКоробкеПередач: Catalog_ТипыКПП | null | DeferredContent;
    ПредыдущийАвтомобиль: Catalog_Модели | null | DeferredContent;
    ПричинаОтказа: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Реклама: Catalog_ИсточникиИнформации | null | DeferredContent;
    Статус: Catalog_СтатусыРабочегоЛиста | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенЗакупки: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Цвет: Catalog_Цвета | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Document_РабочийЛист_Опции {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_РабочийЛист_ДругиеВарианты {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ЗаказНаАвтомобиль_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цвет_Key: string | null;
    Интерьер_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ЗаказНаАвтомобиль: Document_ЗаказНаАвтомобиль | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    Цвет: Catalog_Цвета | null | DeferredContent;
    Интерьер: Catalog_ТипыСалона | null | DeferredContent;
}
export interface Document_РабочийЛист_Возражения {
    Ref_Key: string;
    LineNumber: string;
    Возражение_Key: string | null;
    Основное: boolean | null;
    Возражение: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
}
export interface Document_РабочийЛист_Пользователи {
    Ref_Key: string;
    LineNumber: string;
    Пользователь_Key: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_РабочийЛистКредитногоОтдела {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Банк_Key: string | null;
    ВалютаЗаявленногоДохода_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ВидОплаты: string | null;
    ДатаОтправкиАнкеты: string | null;
    ДатаПолученияАнкетыБанком: string | null;
    ДатаПринятияРешения: string | null;
    ДатаСделки: string | null;
    ДокументОснование: string | null;
    ЗаявленныйДоход: string | null;
    Клиент: string | null;
    Комментарий: string | null;
    КредитнаяПрограмма_Key: string | null;
    КурсВалютыУпр: string | null;
    КурсДокумента: string | null;
    МенеджерКредитногоОтдела_Key: string | null;
    УдалитьНаименованиеКлиента: string | null;
    Организация_Key: string | null;
    ПервоначальныйВзнос: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПричинаОтказа_Key: string | null;
    Проект_Key: string | null;
    ПроцентнаяСтавка: string | null;
    СрокКредита: string | null;
    Статус_Key: string | null;
    СтоимостьАвтомобиля: string | null;
    СуммаКредита: string | null;
    ТребованиеКПодтверждениюДохода: string | null;
    ХозОперация_Key: string | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    НомерТелефона: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    ВидПервичногоКонтакта: string | null;
    ДокументОснование_Type: string | null;
    Клиент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Банк: Catalog_Банки | null | DeferredContent;
    ВалютаЗаявленногоДохода: Catalog_Валюты | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    КредитнаяПрограмма: Catalog_КредитныеПрограммы | null | DeferredContent;
    МенеджерКредитногоОтдела: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПричинаОтказа: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Статус: Catalog_СтатусыРабочегоЛиста | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Document_РабочийЛистОтделаСтрахования {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ВидОплаты: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    КурсВалютыУпр: string | null;
    КурсДокумента: string | null;
    МенеджерОтделаСтрахования_Key: string | null;
    УдалитьНаименованиеКлиента: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПричинаОтказа_Key: string | null;
    Проект_Key: string | null;
    Статус_Key: string | null;
    Страхователь: string | null;
    ТипЦен_Key: string | null;
    ХозОперация_Key: string | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    НомерТелефона: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    ВидПервичногоКонтакта: string | null;
    ВариантыСтрахования: Array<Document_РабочийЛистОтделаСтрахования_ВариантыСтрахования_RowType>;
    ДокументОснование_Type: string | null;
    Страхователь_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    МенеджерОтделаСтрахования: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПричинаОтказа: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Статус: Catalog_СтатусыРабочегоЛиста | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Document_РабочийЛистОтделаСтрахования_ВариантыСтрахования {
    Ref_Key: string;
    LineNumber: string;
    ОбъектСтрахования: string | null;
    ВидСтрахования: string | null;
    ПрограммаСтрахования_Key: string | null;
    Страховщик_Key: string | null;
    СтраховаяСумма: string | null;
    Тариф: string | null;
    СуммаБрутто: string | null;
    СуммаНетто: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПроцентКомиссии: string | null;
    СуммаКомиссии: string | null;
    СуммаПремии: string | null;
    ЭтоПролонгация: boolean | null;
    Примечание: string | null;
    ОбъектСтрахования_Type: string | null;
    ПрограммаСтрахования: Catalog_ПрограммыСтрахования | null | DeferredContent;
    Страховщик: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_Разукомплектация {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ЦенаКомплекта: string | null;
    Комплект_Key: string | null;
    КоличествоКомплектов: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ХарактеристикаКомплекта_Key: string | null;
    ЦенаКомплектаРозничная: string | null;
    ДокументОснование_Key: string | null;
    Проект_Key: string | null;
    Ячейка_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_Разукомплектация_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Комплект: Catalog_Номенклатура | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ХарактеристикаКомплекта: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ДокументОснование: Document_Комплектация | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_Разукомплектация_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовВременный {
    ПрайсЛист_Key: string;
    АртикулДляПоиска: string;
    Производитель_Key: string;
    ДатаЗаписи: string;
    КодПредложения: string;
    Наименование: string | null;
    НаименованиеИностранное: string | null;
    Цена: string | null;
    Количество: string | null;
    ЗапретПродажи: boolean | null;
    ЗапретЗакупки: boolean | null;
    КратностьПоставок: string | null;
    КлючСтрокиПоставщика: string | null;
    ТегПозиции: string | null;
    Валюта_Key: string | null;
    СрокПоставкиМинимальный: string | null;
    СрокПоставкиМаксимальный: string | null;
    СрокПоставки: string | null;
    Артикул: string | null;
    СнятаСПроизводства: boolean | null;
    Вес: string | null;
    Объем: string | null;
    ПроизводительВПрайсЛисте: string | null;
    АртикулВПрайсЛисте: string | null;
    КоличествоВПрайсЛисте: string | null;
    СрокПоставкиВПрайсЛисте: string | null;
    ОстальныеПоляВПрайсЛисте_Base64Data: string | null;
    ЗапретЗагрузки: boolean | null;
    ЕстьДубли: boolean | null;
    Количество_Type: string | null;
    ОстальныеПоляВПрайсЛисте_Type: string | null;
    ОстальныеПоляВПрайсЛисте: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
    Производитель: Catalog_Производители | null | DeferredContent;
    Валюта: Catalog_Валюты | null | DeferredContent;
}
export interface Document_РаспределениеЗаказаПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    Контрагент: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_РаспределениеЗаказаПокупателя_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_РаспределениеЗаказаПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ЗаказПоставщику: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщику_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_Рассылка {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Анкета_Key: string | null;
    Автор_Key: string | null;
    ДокументОснование: string | null;
    Комментарий: string | null;
    Менеджер_Key: string | null;
    НомерОтправителяSMS: string | null;
    Организация_Key: string | null;
    ОтправительПредставление: string | null;
    ПодразделениеКомпании_Key: string | null;
    Проект_Key: string | null;
    Реклама_Key: string | null;
    Состояние: string | null;
    ТекстПисьма: string | null;
    Тема: string | null;
    УчетнаяЗапись_Key: string | null;
    УведомитьОДоставке: boolean | null;
    УведомитьОПрочтении: boolean | null;
    ФорматТекста: string | null;
    ХозОперация_Key: string | null;
    Получатели: Array<Document_Рассылка_Получатели_RowType>;
    ПрикрепленныеФайлы: Array<Document_Рассылка_ПрикрепленныеФайлы_RowType>;
    ДокументОснование_Type: string | null;
    Анкета: Catalog_ТиповыеАнкеты | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Реклама: Catalog_ИсточникиИнформации | null | DeferredContent;
    УчетнаяЗапись: Catalog_УчетныеЗаписиЭлектроннойПочты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_Рассылка_Получатели {
    Ref_Key: string;
    LineNumber: string;
    SMS_Key: string | null;
    Адрес: string | null;
    АдресЭлектроннойПочты: string | null;
    КодГруппыАдреса: string | null;
    Опрос_Key: string | null;
    Отказ: boolean | null;
    Получатель_Key: string | null;
    Представление: string | null;
    РезультатОбработкиЗвонка: string | null;
    Событие_Key: string | null;
    Телефон: string | null;
    ЭлектронноеПисьмо_Key: string | null;
    ЖалобаКлиента_Key: string | null;
    SMS: Document_SMS | null | DeferredContent;
    Опрос: Document_Опрос | null | DeferredContent;
    Получатель: Catalog_Контрагенты | null | DeferredContent;
    Событие: Document_Событие | null | DeferredContent;
    ЭлектронноеПисьмо: Document_ЭлектронноеПисьмо | null | DeferredContent;
    ЖалобаКлиента: Document_ЖалобаКлиента | null | DeferredContent;
}
export interface Document_Рассылка_ПрикрепленныеФайлы {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Файл_Base64Data: string | null;
    Размер: string | null;
    Файл_Type: string | null;
    Файл: string | null;
}
export interface Document_РасходныйСкладскойОрдер {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВладелецТовара: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    _ЛВГ_СпособДоставки_Key: string | null;
    _ЛВГ_АдресаДоставки: string | null;
    _ЛВГ_Перевозчик_Key: string | null;
    _ЛВГ_СтоимостьДоставкиТК: string | null;
    _ЛВГ_ДатаОтгрузки: string | null;
    _ЛВГ_Сектор: string | null;
    _ЛВГ_Упакован: boolean | null;
    _ЛВГ_СтоимостьДоставки: string | null;
    _ЛВГ_Телефон: string | null;
    Товары: Array<Document_РасходныйСкладскойОрдер_Товары_RowType>;
    ВладелецТовара_Type: string | null;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    _ЛВГ_СпособДоставки: Catalog__ЛВГ_СпособыДоставки | null | DeferredContent;
    _ЛВГ_Перевозчик: Catalog__ЛВГ_Перевозчики | null | DeferredContent;
}
export interface Document_РасходныйСкладскойОрдер_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_ГраницыВзаиморасчетов {
    ДоговорВзаиморасчетов_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_РасходныйСкладскойОрдерНаАвтомобили {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВладелецТовара_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_РасходныйСкладскойОрдерНаАвтомобили_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВладелецТовара: Catalog_Контрагенты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_РасходныйСкладскойОрдерНаАвтомобили_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Ячейка_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_РеализацияАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Менеджер_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Заказчик_Key: string | null;
    Карточка_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ВидОплаты: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    Проект_Key: string | null;
    ТипЦен_Key: string | null;
    СкидкаНаценкаАвтомобили_Key: string | null;
    ЗначениеСкидкиНаценкиАвтомобили: string | null;
    СуммаСкидкиНаценкиАвтомобили: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Автомобили: Array<Document_РеализацияАвтомобилей_Автомобили_RowType>;
    Товары: Array<Document_РеализацияАвтомобилей_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Заказчик: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    СкидкаНаценкаАвтомобили: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_РеализацияАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    АвтомобильБезЗаказа: boolean | null;
    ЗаказНаАвтомобиль_Key: string | null;
    СебестоимостьАвтомобиля: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ЗаказНаАвтомобиль: Document_ЗаказНаАвтомобиль | null | DeferredContent;
}
export interface Document_РеализацияАвтомобилей_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_РезервированиеАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Менеджер_Key: string | null;
    Автомобили: Array<Document_РезервированиеАвтомобилей_Автомобили_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ДокументОснование: Document_ЗаказНаАвтомобиль | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
}
export interface Document_РезервированиеАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    РезервироватьБезЗаказа: boolean | null;
    СрокСнятияРезерва: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Document_РезервированиеЗаказовПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    Контрагент: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_РезервированиеЗаказовПокупателя_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_РезервированиеЗаказовПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    МестоРазмещения_Key: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    МестоРазмещения: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_СнятиеРаспределенияЗаказовПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    Контрагент: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    КорректировкаЗаказа: boolean | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    _ЛВГ_НеОтправлятьПисьмоМенеджеру: boolean | null;
    Товары: Array<Document_СнятиеРаспределенияЗаказовПокупателя_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_СнятиеРаспределенияЗаказовПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ЗаказПоставщика: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_Комментарий: string | null;
    ЗаказПоставщика_Type: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_СнятиеРезервовЗаказовПокупателя {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    Контрагент: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    КорректировкаЗаказа: boolean | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_СнятиеРезервовЗаказовПокупателя_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Контрагент_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_СнятиеРезервовЗаказовПокупателя_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    МестоРазмещения_Key: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    МестоРазмещения: Catalog_СкладыКомпании | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_НастройкиПакетнойПечати {
    Подразделение_Key: string;
    Сотрудник_Key: string;
    ТипДокумента: string;
    ИмяМакета: string;
    ИмяНастройки: string;
    КоличествоКопий: number | null;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
}
export interface Document_СписаниеАвтомобилей {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ПодразделениеЗатрат_Key: string | null;
    СтатьяСписанияТМЦ_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Автомобили: Array<Document_СписаниеАвтомобилей_Автомобили_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ПодразделениеЗатрат: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СтатьяСписанияТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_СписаниеАвтомобилей_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface Document_СписаниеАктивов {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    ПричинаСписания: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Активы: Array<Document_СписаниеАктивов_Активы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СтатьяДоходовИРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface Document_СписаниеАктивов_Активы {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Количество: string | null;
    ПрочийАктив: Catalog_ПрочиеАктивы | null | DeferredContent;
}
export interface Document_СписаниеКодовМаркировки {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    Комментарий: string | null;
    Статус: string | null;
    ПричинаСписания: string | null;
    Товары: Array<Document_СписаниеКодовМаркировки_Товары_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_СписаниеКодовМаркировки_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ПричинаСписания: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_СписаниеТоваров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    СкладКомпании_Key: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ПодразделениеЗатрат_Key: string | null;
    СтатьяСписанияТМЦ_Key: string | null;
    ДокументОснование: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_СписаниеТоваров_Товары_RowType>;
    КодыМаркировки: Array<Document_СписаниеТоваров_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ПодразделениеЗатрат: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СтатьяСписанияТМЦ: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_СписаниеТоваров_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    Ячейка: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface Document_СписаниеТоваров_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_СтраховойПолис {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автомобиль_Key: string | null;
    Автор_Key: string | null;
    ВалютаДокумента_Key: string | null;
    ВидДействияДоговора: number | null;
    ВидСтрахования: string | null;
    ДатаВыдачи: string | null;
    ДатаНачалаИспользованияТС1: string | null;
    ДатаНачалаИспользованияТС2: string | null;
    ДатаНачалаИспользованияТС3: string | null;
    ДатаНачалаСтрахования: string | null;
    ДатаОкончанияИспользованияТС1: string | null;
    ДатаОкончанияИспользованияТС2: string | null;
    ДатаОкончанияИспользованияТС3: string | null;
    ДатаОкончанияСтрахования: string | null;
    ДокументОснование_Key: string | null;
    ДолжностьСтраховщика_Key: string | null;
    Комментарий: string | null;
    КурсВалютыУпр: string | null;
    КурсДокумента: string | null;
    НомерКвитанции: string | null;
    НомерПолиса: string | null;
    ОплатаКвитанцииКартой: boolean | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПрограммаСтрахования_Key: string | null;
    Проект_Key: string | null;
    СерияКвитанции: string | null;
    СерияПолиса: string | null;
    СобственникТС_Key: string | null;
    СрокСтрахования: string | null;
    Страхователь_Key: string | null;
    Страховщик_Key: string | null;
    СуммаПремии: string | null;
    ТранспортноеСредство_Key: string | null;
    ХозОперация_Key: string | null;
    ЛицаДопущенныеКУправлениюТС: Array<Document_СтраховойПолис_ЛицаДопущенныеКУправлениюТС_RowType>;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ДокументОснование: Document_РабочийЛистОтделаСтрахования | null | DeferredContent;
    ДолжностьСтраховщика: Catalog_Должности | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПрограммаСтрахования: Catalog_ПрограммыСтрахования | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СобственникТС: Catalog_Контрагенты | null | DeferredContent;
    Страхователь: Catalog_Контрагенты | null | DeferredContent;
    Страховщик: Catalog_Контрагенты | null | DeferredContent;
    ТранспортноеСредство: Catalog_Модели | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_СтраховойПолис_ЛицаДопущенныеКУправлениюТС {
    Ref_Key: string;
    LineNumber: string;
    ЛицоДопущенное_Key: string | null;
    ВодительскоеУдостоверение_Key: string | null;
    ГодНачалаВодительскогоСтажа: string | null;
    ВодительскийСтаж: number | null;
    ЛицоДопущенное: Catalog_Контрагенты | null | DeferredContent;
    ВодительскоеУдостоверение: Catalog_ПодтверждающиеДокументы | null | DeferredContent;
}
export interface Document_СчетНаОплатуЗаАвтомобили {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    Заказчик_Key: string | null;
    Карточка_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ВидОплаты: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    СкидкаНаценкаАвтомобили_Key: string | null;
    ЗначениеСкидкиНаценкиАвтомобили: string | null;
    СуммаСкидкиНаценкиАвтомобили: string | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    РасчетныйСчетОрганизации_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    ДействителенДо: string | null;
    Автомобили: Array<Document_СчетНаОплатуЗаАвтомобили_Автомобили_RowType>;
    Товары: Array<Document_СчетНаОплатуЗаАвтомобили_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    Заказчик: Catalog_Контрагенты | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СкидкаНаценкаАвтомобили: Catalog_ТипыСкидок | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    РасчетныйСчетОрганизации: Catalog_БанковскиеСчета | null | DeferredContent;
}
export interface Document_СчетНаОплатуЗаАвтомобили_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Автомобиль: string | null;
    ВариантКомплектации_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    Комментарий: string | null;
    СебестоимостьАвтомобиля: string | null;
    Автомобиль_Type: string | null;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_СчетНаОплатуЗаАвтомобили_Товары {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_СчетОтПоставщика {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    РасчетныйСчетКонтрагента_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document_СчетОтПоставщика_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    РасчетныйСчетКонтрагента: Catalog_БанковскиеСчета | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_СчетОтПоставщика_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Комментарий: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_СчетОтПоставщикаЗаАвтомобили {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ДокументОснование: string | null;
    РасчетныйСчетКонтрагента_Key: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    Автомобили: Array<Document_СчетОтПоставщикаЗаАвтомобили_Автомобили_RowType>;
    Опции: Array<Document_СчетОтПоставщикаЗаАвтомобили_Опции_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    РасчетныйСчетКонтрагента: Catalog_БанковскиеСчета | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_СчетОтПоставщикаЗаАвтомобили_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Автомобиль: string | null;
    ВариантКомплектации_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Комментарий: string | null;
    Автомобиль_Type: string | null;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_СчетОтПоставщикаЗаАвтомобили_Опции {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Опция: Catalog_Опции | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
}
export interface Document_СчетФактураВыданный {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    ПлатежноРасчетныеДокументы: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    ТипЦенРабот_Key: string | null;
    СуммаДокумента: string | null;
    СуммаНДСДокумента: string | null;
    Грузополучатель_Key: string | null;
    ХозОперация_Key: string | null;
    Проект_Key: string | null;
    СкидкаНаценкаРаботы_Key: string | null;
    ЗначениеСкидкиНаценкиРабот: string | null;
    СуммаСкидкиНаценкиРабот: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Выставлен: boolean | null;
    ДатаВыставления: string | null;
    СчетФактураНеВыставляется: boolean | null;
    КодСпособаВыставления: number | null;
    Исправление: boolean | null;
    НомерИсправления: string | null;
    НомерИсправляемогоКорректировочногоДокумента: string | null;
    ДатаИсправляемогоКорректировочногоДокумента: string | null;
    НомерИсходногоДокумента: string | null;
    ДатаИсходногоДокумента: string | null;
    УчитыватьИсправлениеИсходногоДокумента: boolean | null;
    НомерИсправленияИсходногоДокумента: string | null;
    ДатаИсправленияИсходногоДокумента: string | null;
    ЕстьКорректировка: boolean | null;
    ЕстьОснование: boolean | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Товары: Array<Document_СчетФактураВыданный_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенРабот: Catalog_ТипыЦен | null | DeferredContent;
    Грузополучатель: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкидкаНаценкаРаботы: Catalog_ТипыСкидок | null | DeferredContent;
}
export interface Document_СчетФактураВыданный_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ГТД_Key: string | null;
    Партия: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения_Type: string | null;
    Партия_Type: string | null;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document_СчетФактураПолученный {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    ДокументОснование: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ТипЦен_Key: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    СуммаНДСДокумента: string | null;
    Грузоотправитель_Key: string | null;
    ХозОперация_Key: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Исправление: boolean | null;
    НомерИсправления: string | null;
    НомерИсправляемогоКорректировочногоДокумента: string | null;
    ДатаИсправляемогоКорректировочногоДокумента: string | null;
    НомерИсходногоДокумента: string | null;
    ДатаИсходногоДокумента: string | null;
    УчитыватьИсправлениеИсходногоДокумента: boolean | null;
    НомерИсправленияИсходногоДокумента: string | null;
    ДатаИсправленияИсходногоДокумента: string | null;
    ЕстьКорректировка: boolean | null;
    ЕстьОснование: boolean | null;
    ИдентификаторГосударственногоКонтракта: string | null;
    Товары: Array<Document_СчетФактураПолученный_Товары_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    Грузоотправитель: Catalog_Контрагенты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
}
export interface Document_СчетФактураПолученный_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ГТД_Key: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения_Type: string | null;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ЗаказПокупателяССайта_AlfaAvto1C_ru {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Контрагент_Key: string | null;
    Комментарий: string | null;
    ДатаХраненияЗаказаНаСайте: string | null;
    СуммаДокумента: string | null;
    Фамилия: string | null;
    Имя: string | null;
    Отчество: string | null;
    Email: string | null;
    Телефон: string | null;
    КонтактныйТелефон: string | null;
    Логин: string | null;
    Skype: string | null;
    Icq: string | null;
    Компания: string | null;
    ТипКомпании: string | null;
    ИНН: string | null;
    КПП: string | null;
    БИК: string | null;
    Банк: string | null;
    ГородБанка: string | null;
    НомерСчета: string | null;
    ЮрСтрана: string | null;
    ЮрРегион: string | null;
    ЮрГород: string | null;
    ЮрУлица: string | null;
    ЮрДом: string | null;
    ЮрКорпус: string | null;
    ЮрКвартира: string | null;
    ФактСтрана: string | null;
    ФактРегион: string | null;
    ФактГород: string | null;
    ФактУлица: string | null;
    ФактДом: string | null;
    ФактКорпус: string | null;
    ФактКвартира: string | null;
    Грузополучатель: string | null;
    ГрузополучательТип: string | null;
    ГрузополучательИНН: string | null;
    ГрузополучательКПП: string | null;
    ГрузополучательБИК: string | null;
    ГрузополучательБанк: string | null;
    ГрузополучательГородБанка: string | null;
    ГрузополучательНомерСчета: string | null;
    ГрузополучательСтрана: string | null;
    ГрузополучательРегион: string | null;
    ГрузополучательГород: string | null;
    ГрузополучательУлица: string | null;
    ГрузополучательДом: string | null;
    ГрузополучательКорпус: string | null;
    ГрузополучательКвартира: string | null;
    ТипЦен_Key: string | null;
    ТипЦенЗакупка_Key: string | null;
    СтрокаДатаХраненияЗаказаНаСайте: string | null;
    Менеджер_Key: string | null;
    ХозОперация_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Автор_Key: string | null;
    Товары: Array<Document_ЗаказПокупателяССайта_AlfaAvto1C_ru_Товары_RowType>;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ТипЦенЗакупка: Catalog_ТипыЦен | null | DeferredContent;
    Менеджер: Catalog_Сотрудники | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_ЗаказПокупателяССайта_AlfaAvto1C_ru_Товары {
    Ref_Key: string;
    LineNumber: string;
    Артикул: string | null;
    НаименованиеПроизводителя: string | null;
    ТоварНаименование: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    Цена: string | null;
    ЗакупочнаяЦена: string | null;
    СуммаВсего: string | null;
    СрокПоставкиВСтроке: string | null;
    IDСайта: string | null;
    ИдентификаторСтроки: string | null;
    Отказ: boolean | null;
    ПоставщикНаименование: string | null;
    ПоставщикИНН: string | null;
    Поставщик_Key: string | null;
    _ЛВГ_КодПрайсЛиста: string | null;
    _ЛВГ_СрокПоставкиЧисло: string | null;
    _ЛВГ_Price_id: string | null;
    _ЛВГ_Псевдоним_Key: string | null;
    _ЛВГ_НаименованиеПрайса: string | null;
    _ЛВГ_АвиаПеревозка: boolean | null;
    _ЛВГ_НаличиеПоЗапросу: boolean | null;
    _ЛВГ_МинСуммаЗаказа: string | null;
    _ЛВГ_ТекущаяСуммаЗаказа_Строка: string | null;
    _ЛВГ_ПрайсВПути_Key: string | null;
    Guid_Перемещения: string | null;
    ПеремещениеВПути_Key: string | null;
    _ЛВГ_Price_id_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Поставщик: Catalog_Контрагенты | null | DeferredContent;
    _ЛВГ_Псевдоним: Catalog_Контрагенты | null | DeferredContent;
    _ЛВГ_ПрайсВПути: Catalog__ЛВГ_ПрайсВПути | null | DeferredContent;
    ПеремещениеВПути: Document_ПеремещениеТоваров | null | DeferredContent;
}
export interface Document_етс_РасчетДоступности {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    ХозОперация_Key: string | null;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаЗаказПоставщику {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    ДокументОснование: string | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ПодразделениеПолучатель_Key: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Товары: Array<Document__ЛВГ_ЗаявкаНаЗаказПоставщику_Товары_RowType>;
    РаспределениеЗаказа: Array<Document__ЛВГ_ЗаявкаНаЗаказПоставщику_РаспределениеЗаказа_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    ПодразделениеПолучатель: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаЗаказПоставщику_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    Распределено: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ИдентификаторСтроки: string | null;
    Поставщик: string | null;
    КлючСтрокиПоставщика: string | null;
    СрокПоставкиВСтроке: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаявкаНаЗаказПоставщику_РаспределениеЗаказа {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя: string | null;
    ЗаказПокупателя_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_сфпДоступныеДляПрослушиванияПользователи {
    Пользователь_Key: string;
    КонтролируемыйПользователь_Key: string;
    ЭтоГруппа: boolean | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    КонтролируемыйПользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаказСобран {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    Автор_Key: string | null;
    Кладовщик_Key: string | null;
    СкладКомпании_Key: string | null;
    ДатаНачалаСборки: string | null;
    КоличествоМест: number | null;
    ДокументОснование_Type: string | null;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Кладовщик: Catalog_Пользователи | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаданиеВодителю {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ВладелецТовара: string | null;
    Комментарий: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    _ЛВГ_СпособДоставки_Key: string | null;
    _ЛВГ_АдресаДоставки: string | null;
    _ЛВГ_Перевозчик_Key: string | null;
    _ЛВГ_СтоимостьДоставкиТК: string | null;
    _ЛВГ_ДатаОтгрузки: string | null;
    _ЛВГ_Сектор: string | null;
    _ЛВГ_КоличествоМест: string | null;
    _ЛВГ_СтоимостьДоставки: string | null;
    Расходники: Array<Document__ЛВГ_ЗаданиеВодителю_Расходники_RowType>;
    ВладелецТовара_Type: string | null;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    _ЛВГ_СпособДоставки: Catalog__ЛВГ_СпособыДоставки | null | DeferredContent;
    _ЛВГ_Перевозчик: Catalog__ЛВГ_Перевозчики | null | DeferredContent;
}
export interface Document__ЛВГ_ЗаданиеВодителю_Расходники {
    Ref_Key: string;
    LineNumber: string;
    Расходник_Key: string | null;
    Расходник: Document_РасходныйСкладскойОрдер | null | DeferredContent;
}
export interface Document__ЕТС_Доставка {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    СкладКомпании_Key: string | null;
    ДокументОснование: string | null;
    ВхДокНомер: string | null;
    ВхДокДата: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    КурсВалютыУпр: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    _ЛВГ_СпособДоставки_Key: string | null;
    ПериодС: string | null;
    ПериодПо: string | null;
    РСО: Array<Document__ЕТС_Доставка_РСО_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    _ЛВГ_СпособДоставки: Catalog__ЛВГ_СпособыДоставки | null | DeferredContent;
}
export interface Document__ЕТС_Доставка_РСО {
    Ref_Key: string;
    LineNumber: string;
    ДокРСО_Key: string | null;
    ДокРСО: Document_РасходныйСкладскойОрдер | null | DeferredContent;
}
export interface InformationRegister_СвязанныеРаботы {
    Авторабота_Key: string;
    СвязаннаяРабота: string;
    Модель_Key: string;
    ВариантКомплектации_Key: string;
    Количество: string | null;
    СвязаннаяРабота_Type: string;
    Авторабота: Catalog_Автоработы | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface Document__ЕТС_ОчисткаДоработанныхРегистров {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    ХозОперация_Key: string | null;
    тмбВнутренниеПартии: boolean | null;
    _ЛВГ_РезервыЗаказовПокупателей: boolean | null;
    _ЛВГ_ЗаказыПоставщикам: boolean | null;
    СкладскиеЗаказы: boolean | null;
    _ЛВГ_ЗаявкиНаТоварВПути: boolean | null;
    _ЛВГ_ТоварыЗаказанные: boolean | null;
    Контрагент_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Автор_Key: string | null;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface Document_ТаможеннаяДекларацияИмпорт {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ХозОперация_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    НомерДекларации: string | null;
    КодТаможни: string | null;
    СуммаТаможенногоСбора: string | null;
    СуммаТаможенногоШтрафа: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    СтатусДекларации: string | null;
    ДокументОснование: string | null;
    СуммаДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    Проект_Key: string | null;
    СкладКомпании_Key: string | null;
    Разделы: Array<Document_ТаможеннаяДекларацияИмпорт_Разделы_RowType>;
    Товары: Array<Document_ТаможеннаяДекларацияИмпорт_Товары_RowType>;
    Автомобили: Array<Document_ТаможеннаяДекларацияИмпорт_Автомобили_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    СтатьяДоходовИРасходов: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_ТаможеннаяДекларацияИмпорт_Разделы {
    Ref_Key: string;
    LineNumber: string;
    НомерРаздела: number | null;
    ТаможеннаяСтоимость: string | null;
    СтавкаПошлины: string | null;
    СуммаПошлины: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Склад_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    НомерДляСФ: string | null;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    Склад: Catalog_СкладыКомпании | null | DeferredContent;
    СтранаПроисхождения: Catalog_КлассификаторСтранМира | null | DeferredContent;
}
export interface Document_ТаможеннаяДекларацияИмпорт_Товары {
    Ref_Key: string;
    LineNumber: string;
    НомерРаздела: number | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    КоличествоБазовое: string | null;
    ТаможеннаяСтоимость: string | null;
    СуммаПошлины: string | null;
    СуммаНДС: string | null;
    Партия: string | null;
    Склад_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    НомерДляСФ: string | null;
    ГТД_Key: string | null;
    Партия_Type: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    Склад: Catalog_СкладыКомпании | null | DeferredContent;
    СтранаПроисхождения: Catalog_КлассификаторСтранМира | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface Document_ТаможеннаяДекларацияИмпорт_Автомобили {
    Ref_Key: string;
    LineNumber: string;
    НомерРаздела: number | null;
    Автомобиль_Key: string | null;
    ТаможеннаяСтоимость: string | null;
    СуммаПошлины: string | null;
    СуммаНДС: string | null;
    Склад_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    НомерДляСФ: string | null;
    ГТД_Key: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    Склад: Catalog_СкладыКомпании | null | DeferredContent;
    СтранаПроисхождения: Catalog_КлассификаторСтранМира | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
}
export interface InformationRegister_ГраницыПроизводство {
    ЗаказНаряд_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface Document_УРВ_Табель {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Цех_Key: string | null;
    Комментарий: string | null;
    ХозОперация_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    ДатаТабеля: string | null;
    Сотрудники: Array<Document_УРВ_Табель_Сотрудники_RowType>;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Цех: Catalog_Цеха | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
}
export interface Document_УРВ_Табель_Сотрудники {
    Ref_Key: string;
    LineNumber: string;
    Сотрудник_Key: string | null;
    Дата: string | null;
    ВидИнтервала_Key: string | null;
    Часы: string | null;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    ВидИнтервала: Catalog_ВидыИнтервалов | null | DeferredContent;
}
export interface Document_ЧекНаОплату {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Организация_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    РегламентированныйУчет: boolean | null;
    Комментарий: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    ВалютаДокумента_Key: string | null;
    КурсДокумента: string | null;
    КурсВалютыУпр: string | null;
    ДокументОснование: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    ТипЦен_Key: string | null;
    СуммаДокумента: string | null;
    ХозОперация_Key: string | null;
    ВидОплаты: string | null;
    КассаККМ_Key: string | null;
    НомерЧека: string | null;
    ДатаФР: string | null;
    НомерДокумента: string | null;
    НомерСмены: string | null;
    Карточка_Key: string | null;
    ПлатежнаяКарта_Key: string | null;
    ПолученоНал: string | null;
    ПолученоБезнал: string | null;
    ФР_Key: string | null;
    ДляПробитияНаФР: boolean | null;
    СкидкаНаценка_Key: string | null;
    ЗначениеСкидкиНаценки: string | null;
    СуммаСкидкиНаценки: string | null;
    Проект_Key: string | null;
    ДатаСоздания: string | null;
    ДатаОперации: string | null;
    БлокироватьПерерасчетСкидок: boolean | null;
    Сделка: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СкладКомпании_Key: string | null;
    ТипСпособаРасчетаККТ: string | null;
    Товары: Array<Document_ЧекНаОплату_Товары_RowType>;
    Оплаты: Array<Document_ЧекНаОплату_Оплаты_RowType>;
    КодыМаркировки: Array<Document_ЧекНаОплату_КодыМаркировки_RowType>;
    ДокументОснование_Type: string | null;
    Сделка_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
    ВалютаДокумента: Catalog_Валюты | null | DeferredContent;
    ТипЦен: Catalog_ТипыЦен | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    КассаККМ: Catalog_КассыККМ | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    ПлатежнаяКарта: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
    ФР: Catalog_Оборудование | null | DeferredContent;
    СкидкаНаценка: Catalog_ТипыСкидок | null | DeferredContent;
    Проект: Catalog_Проекты | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface Document_ЧекНаОплату_Товары {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    СкидкаНаТовар: Catalog_ТипыСкидок | null | DeferredContent;
    СтавкаНДС: Catalog_СтавкиНДС | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
    ГТД: Catalog_ГТД | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ЧекНаОплату_Оплаты {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
    ТипОплаты: Catalog_ТипыОплат | null | DeferredContent;
    ТипПлатежнойКарты: Catalog_ТипыПлатежныхКарт | null | DeferredContent;
    Карточка: Catalog_Карточки | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    ДоговорВзаиморасчетов: Catalog_ДоговорыВзаиморасчетов | null | DeferredContent;
}
export interface Document_ЧекНаОплату_КодыМаркировки {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface InformationRegister_НеобходимостьВыгрузкиАналоговНаСайт_AlfaAvto1C_ru {
    ИдентификаторГруппы: string;
    Артикул: string;
    Производитель_Key: string;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface InformationRegister_ГруппыАналогов {
    ИдентификаторГруппы: string;
    АртикулДляПоиска: string;
    Производитель_Key: string;
    Наименование: string | null;
    ГлавныйПоГруппе: boolean | null;
    ГлавныйПоПроизводителю: boolean | null;
    Артикул: string | null;
    Производитель: Catalog_Производители | null | DeferredContent;
}
export interface Document_ЭлектронноеПисьмо {
    Ref_Key: string;
    DataVersion: string | null;
    Number: string | null;
    Date: string | null;
    DeletionMark: boolean | null;
    Posted: boolean | null;
    Автор_Key: string | null;
    Важность: string | null;
    ГруппаПисем_Key: string | null;
    ДатаОтправления: string | null;
    ДатаПолучения: string | null;
    ДокументОснование: string | null;
    ЕстьВложения: boolean | null;
    ИдентификаторПисьма: string | null;
    Комментарий: string | null;
    НеРассмотрено: boolean | null;
    Организация_Key: string | null;
    Ответ: boolean | null;
    ОтправительПредставление: string | null;
    Переадресация: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    ПолучателиПредставление: string | null;
    СтатусПисьма: string | null;
    ТекстПисьма: string | null;
    Тема: string | null;
    УчетнаяЗапись_Key: string | null;
    ФорматТекста: string | null;
    ХозОперация_Key: string | null;
    СсылкаНаОбъект_Key: string | null;
    УведомитьОДоставке: boolean | null;
    УведомитьОПрочтении: boolean | null;
    Получатели: Array<Document_ЭлектронноеПисьмо_Получатели_RowType>;
    ПрикрепленныеФайлы: Array<Document_ЭлектронноеПисьмо_ПрикрепленныеФайлы_RowType>;
    ДокументОснование_Type: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ГруппаПисем: Catalog_ГруппыПисемЭлектроннойПочты | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    УчетнаяЗапись: Catalog_УчетныеЗаписиЭлектроннойПочты | null | DeferredContent;
    ХозОперация: Catalog_ХозОперации | null | DeferredContent;
    СсылкаНаОбъект: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_ЭлектронноеПисьмо_Получатели {
    Ref_Key: string;
    LineNumber: string;
    АдресЭлектроннойПочты: string | null;
    Представление: string | null;
    СсылкаНаОбъект_Key: string | null;
    КодГруппыАдреса: string | null;
    СсылкаНаОбъект: Catalog_Контрагенты | null | DeferredContent;
}
export interface Document_ЭлектронноеПисьмо_ПрикрепленныеФайлы {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Файл_Base64Data: string | null;
    Размер: string | null;
    Файл_Type: string | null;
    Файл: string | null;
}
export interface InformationRegister_ПраваИНастройки {
    Объект: string;
    ПравоНастройка_Key: string;
    Значение: string | null;
    Объект_Type: string;
    Значение_Type: string | null;
}
export interface InformationRegister_ЗапрещенныеСкладыКомпании {
    Пользователь_Key: string;
    СкладКомпании_Key: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface InformationRegister_CRM_ГруппаТелефоновДляПерехвата {
    Пользователь_Key: string;
    НомерВнТелефона: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ЗаметкиПользователей {
    Объект: string;
    Автор_Key: string;
    Дата: string;
    ТекстЗаметки: string | null;
    Напоминать: boolean | null;
    Объект_Type: string;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_сфпНомераТелефоновДляПоиска {
    Объект: string;
    Вид_Key: string;
    ПорядковыйНомер: number;
    НомерТелефона: string | null;
    Представление: string | null;
    Пользователь_Key: string | null;
    ВнутреннийНомер: string | null;
    НомерТелефонаДляПоиска: string | null;
    Объект_Type: string;
    Вид: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_смсПараметры {
    ДатаПолученияСМС: string | null;
    КоличествоНомеров: string | null;
    МаксАктуальностьДоставки: number | null;
    МаксДлительностьДоставки: number | null;
    Миллисекунда: number | null;
    НомераОтправителя: string | null;
    НомерСессии: string | null;
    ОстатокСМС: string | null;
    SurrogateKey: number;
}
export interface InformationRegister_Кураторы {
    Контрагент_Key: string;
    Куратор_Key: string;
    Договор: string;
    Комментарий: string | null;
    Договор_Type: string;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Куратор: Catalog_Сотрудники | null | DeferredContent;
}
export interface InformationRegister_CRM_НастройкиИХранилище {
    Пользователь_Key: string;
    Идентификатор: string;
    Данные_Base64Data: string | null;
    Значение: string | null;
    Данные_Type: string | null;
    Значение_Type: string | null;
    Данные: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_CRM_СписокДоступныхНомеровПользователя {
    Пользователь_Key: string;
    НомерТелефона: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_DSS {
    Пользователь_Key: string;
    Номер: string;
    Порядок: string;
    Название: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_Автомобили {
    Period: string;
    Автомобиль_Key: string;
    ВидЗначения: string;
    Значение: string | null;
    Значение_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface InformationRegister__ЕТС_РазрешенныеРегионы {
    Пользователь_Key: string;
    Регион: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_атВебПрайсЛисты {
    ПрайсЛист_Key: string;
    ИдентификаторЗапроса: string;
    ДатаАктуальности: string | null;
    КоличествоПредложений: string | null;
    Артикул: string | null;
    Производитель: string | null;
    ПроизводительКод: string | null;
    Номенклатура: string | null;
    Значение_Base64Data: string | null;
    Обработан: boolean | null;
    Производитель_Type: string | null;
    Номенклатура_Type: string | null;
    Значение_Type: string | null;
    Значение: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
}
export interface InformationRegister_ГраницыЗаказы {
    Заказ: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    Заказ_Type: string;
    ДокументСсылка_Type: string | null;
}
export interface InformationRegister_атИнформация {
    АртикулДляПоиска: string;
    Производитель: string;
    ДатаАктуальности: string | null;
    СтатусЗапроса: number | null;
    Наименование: string | null;
    Артикул: string | null;
    Значение_Base64Data: string | null;
    Производитель_Type: string;
    Значение_Type: string | null;
    Значение: string | null;
}
export interface InformationRegister_атНастройки {
    ВидНастройки: string;
    Объект: string;
    Значение: string | null;
    ДополнительныеДанные_Base64Data: string | null;
    Объект_Type: string;
    Значение_Type: string | null;
    ДополнительныеДанные_Type: string | null;
    ДополнительныеДанные: string | null;
}
export interface InformationRegister_атРабочиеЛисты {
    Автор: string;
    Объект: string;
    Дата: string | null;
    Клиент: string | null;
    Значение_Base64Data: string | null;
    Запросы: boolean | null;
    ВариантыПоставки: boolean | null;
    ВидОбъекта: string | null;
    Автор_Type: string;
    Объект_Type: string;
    Клиент_Type: string | null;
    Значение_Type: string | null;
    Значение: string | null;
}
export interface InformationRegister_атРабочиеЛистыИстория {
    Автор_Key: string;
    Клиент: string;
    Автомобиль: string;
    Модель_Key: string;
    Дата: string | null;
    Телефон: string | null;
    Значение_Base64Data: string | null;
    Клиент_Type: string;
    Автомобиль_Type: string;
    Значение_Type: string | null;
    Значение: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
}
export interface InformationRegister_ВыполнениеСервисныхКампаний {
    VIN: string;
    СервиснаяКампания_Key: string;
    ДатаВыполнения: string | null;
    ДокументВыполнения_Key: string | null;
    Автор_Key: string | null;
    СервиснаяКампания: Catalog_СервисныеКампании | null | DeferredContent;
    ДокументВыполнения: Document_ЗаказНаряд | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ГраницыАвтомобили {
    СкладКомпании_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface InformationRegister_ГраницыЗаказыНаАвтомобили {
    Автомобиль_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface InformationRegister_ГраницыКомплектация {
    Автомобиль_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface InformationRegister_сфпПравилаЗаписиТелефонныхПереговоров {
    Пользователь_Key: string;
    НомерВнТелефона: string;
    Контакт: string;
    НомерТелефона: string;
    Контакт_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовПравилаЗагрузки {
    ПрайсЛист_Key: string;
    НазначениеПравила: string;
    ОбъектПравила: string;
    ИдентификаторПравила: string;
    ВидПравила: string | null;
    ИмяРеквизитаПрайсЛиста: string | null;
    Значение: string | null;
    ПорядокПрименения: number | null;
    ЗначениеОригинальное: string | null;
    ОбъектПравила_Type: string;
    Значение_Type: string | null;
    ЗначениеОригинальное_Type: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
}
export interface InformationRegister_ГраницыОрдерныйСклад {
    СкладКомпании_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface InformationRegister_ГраницыПартий {
    СкладКомпании_Key: string;
    МоментВремени: string | null;
    ДокументСсылка: string | null;
    ДокументСсылка_Type: string | null;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
}
export interface InformationRegister_ГрафикПоставок {
    ЗаказПокупателя: string;
    ИдентификаторСтроки: string;
    Номенклатура_Key: string;
    ХарактеристикаНоменклатуры_Key: string;
    ДатаПоставки: string;
    Контрагент: string;
    ДатаПоступления: string | null;
    Информация: string | null;
    Количество: string | null;
    ЗаказПокупателя_Type: string;
    Контрагент_Type: string;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_ПоказателиОптимальнойЗагрузкиРабочихМест {
    Period: string;
    РабочееМесто: string;
    КоличествоАвтомобилей: string | null;
    РабочееМесто_Type: string;
}
export interface InformationRegister_ГрафикРаботКалендарный {
    График_Key: string;
    Дата: string;
    НачалоРабочегоВремени: string;
    КонецРабочегоВремени: string;
    Смена_Key: string;
    ВидДня: string | null;
    Банковский: boolean | null;
    Продолжительность: string | null;
    ВидИнтервала_Key: string | null;
    Комментарий: string | null;
    График: Catalog_ГрафикиРаботы | null | DeferredContent;
    Смена: Catalog_Смены | null | DeferredContent;
    ВидИнтервала: Catalog_ВидыИнтервалов | null | DeferredContent;
}
export interface InformationRegister_ДополнительныеПредложенияДокументов {
    Документ_Key: string;
    ДополнительноеПредложение_Key: string;
    Количество: string | null;
    ИдентификаторМобильногоУстройства: string | null;
    Документ: Document_ЗаявкаНаРемонт | null | DeferredContent;
    ДополнительноеПредложение: Catalog_Автоработы | null | DeferredContent;
}
export interface InformationRegister_ДоступКДокументам {
    Пользователь_Key: string;
    Право_Key: string;
    Объект: string;
    ДоступЕсть: boolean | null;
    Объект_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ЖурналОтправкиВЕАИСТО {
    Документ_Key: string;
    Статус: string | null;
    Действие: string | null;
    НомерКаточкиНаСервере: string | null;
    IDКарточкиНаСервере: string | null;
    Документ: Document_ТехническоеДиагностирование | null | DeferredContent;
}
export interface InformationRegister_ЖурналРегистрацииДействийКассира {
    Пользователь_Key: string;
    Оборудование_Key: string;
    Источник_Key: string;
    GUID: string;
    Дата: string;
    Действие: string;
    Код: string;
    Описание: string;
    Объект_Key: string;
    Тип: number;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    Оборудование: Catalog_Оборудование | null | DeferredContent;
    Источник: Catalog_Компьютеры | null | DeferredContent;
    Объект: Document_Чек | null | DeferredContent;
}
export interface InformationRegister_ЖурналСостояний {
    Period: string;
    Объект: string;
    Состояние: string | null;
    Автор: string | null;
    Компьютер: string | null;
    Объект_Type: string;
    Состояние_Type: string | null;
    Автор_Type: string | null;
}
export interface InformationRegister_ЗаголовкиПолученныхПисем {
    УчетнаяЗапись_Key: string;
    ЗаголовкиПисем_Base64Data: string | null;
    ЗаголовкиПисем_Type: string | null;
    ЗаголовкиПисем: string | null;
    УчетнаяЗапись: Catalog_УчетныеЗаписиЭлектроннойПочты | null | DeferredContent;
}
export interface InformationRegister_ЗадачиПланировщика {
    Пользователь_Key: string;
    ВидЗадачи: string;
    Объект: string;
    ПериодЗапускаЗадачи: string;
    МоментЗапускаЗадачи: string;
    ДействиеПриОшибке: string;
    Периодическая: boolean;
    ДатаИВремяОднократногоЗапуска: string;
    УдалятьЗадачуПослеЗапуска: boolean;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ЗаказыMicroCat {
    Дата: string;
    НомерТранзакции: string;
    Пользователь_Key: string;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Заказ_Base64Data: string | null;
    ДеревоСвязанныхРабот_Base64Data: string | null;
    Заказ_Type: string | null;
    ДеревоСвязанныхРабот_Type: string | null;
    Заказ: string | null;
    ДеревоСвязанныхРабот: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
}
export interface InformationRegister_ЗапрещенныеШтрихКоды {
    ШтрихКод: string;
    ЭтоПрефикс: boolean | null;
}
export interface InformationRegister_ЗначениеCheckList {
    Объект: string;
    CheckList_Key: string;
    GUID: string;
    Значение: string | null;
    Checked: boolean | null;
    Порядок: number | null;
    Объект_Type: string;
    Значение_Type: string | null;
    CheckList: Catalog_CheckList | null | DeferredContent;
}
export interface InformationRegister_КартинкиИФайлы {
    Объект: string;
    Идентификатор: string;
    ИмяФайла: string | null;
    ДатаСохранения: string | null;
    РазмерФайла: string | null;
    Комментарий: string | null;
    Данные_Base64Data: string | null;
    ДанныеВоВнешнемФайле: boolean | null;
    Картинка: boolean | null;
    Объект_Type: string;
    Данные_Type: string | null;
    Данные: string | null;
}
export interface InformationRegister_Клавиши {
    Клавиатура_Key: string;
    КодКлавиши: string;
    Объект_Key: string | null;
    Действие: string | null;
    НаименованиеКнопки: string | null;
    Клавиатура: Catalog_НастройкиКлавиатур | null | DeferredContent;
    Объект: Catalog_Номенклатура | null | DeferredContent;
}
export interface InformationRegister_КодыМаркировкиДляПечати {
    ДокументОснование_Key: string;
    Номенклатура_Key: string;
    ХарактеристикаНоменклатуры_Key: string;
    КодМаркировки: string;
    ДатаПечати: string | null;
    ДокументОснование: Document_ЗаказКодовМаркировки | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_КонтактнаяИнформация {
    Объект: string;
    Тип: string;
    Вид_Key: string;
    ЗначениеПоУмолчанию: boolean | null;
    Комментарий: string | null;
    Поле1: string | null;
    Поле2: string | null;
    Поле3: string | null;
    Поле4: string | null;
    Поле5: string | null;
    Поле6: string | null;
    Поле7: string | null;
    Поле8: string | null;
    Поле9: string | null;
    Представление: string | null;
    Поле10: string | null;
    Поле11: string | null;
    Поле12: string | null;
    СтанцияМетро_Key: string | null;
    ГородскойРайон_Key: string | null;
    CRM_ПолеХраненияНомера: string | null;
    ТипДома: string | null;
    ТипКорпуса: string | null;
    ТипКвартиры: string | null;
    _ЛВГ_Сектор: number | null;
    _ЛВГ_СтоимостьДоставки: string | null;
    КраткоеПредставление: boolean | null;
    Объект_Type: string;
    Вид: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
    СтанцияМетро: Catalog_СтанцииМетро | null | DeferredContent;
    ГородскойРайон: Catalog_Районы | null | DeferredContent;
}
export interface InformationRegister_Корзина {
    Номер: string;
    Дата: string;
    Клиент: string;
    ПодразделениеКомпании_Key: string;
    Значение_Base64Data: string | null;
    Автомобиль: string | null;
    ПричинаОтказа_Key: string | null;
    Клиент_Type: string;
    Значение_Type: string | null;
    Автомобиль_Type: string | null;
    Значение: string | null;
    ПодразделениеКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ПричинаОтказа: Catalog_ВозраженияИПричиныОтказов | null | DeferredContent;
}
export interface InformationRegister_НапоминаниеОЗаписиНаРемонт {
    ЗаявкаНаРемонт_Key: string;
    ДокументSMS_Key: string | null;
    ДатаЗапланированнойОтправки: string | null;
    ДатаНачалаРемонта: string | null;
    ДатаРеальнойОтправки: string | null;
    ЗаявкаНаРемонт: Document_ЗаявкаНаРемонт | null | DeferredContent;
    ДокументSMS: Document_SMS | null | DeferredContent;
}
export interface InformationRegister_ОбменСAudaPadWebТаблицаСоответствий {
    Артикул: string;
    Наименование: string;
    НаименованиеПолное: string;
    Модель_Key: string;
    Номенклатура: string | null;
    Номенклатура_Type: string | null;
    Модель: Catalog_Модели | null | DeferredContent;
}
export interface InformationRegister_Напоминания {
    Пользователь_Key: string;
    Автор_Key: string;
    Завершено: boolean;
    РеальнаяДатаОповещения: string;
    Объект: string;
    ДатаАктуальности: string | null;
    ДатаНачала: string | null;
    ДатаОповещения: string | null;
    Описание: string | null;
    Редактирование: boolean | null;
    СрокДоНачала: string | null;
    Тема: string | null;
    ТипПериода: string | null;
    УдалитьПоИстеченииСрока: boolean | null;
    Объект_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_НастройкиПлановОбмена {
    Узел: string;
    Наименование: string;
    Значение_Base64Data: string | null;
    Узел_Type: string;
    Значение_Type: string | null;
    Значение: string | null;
}
export interface InformationRegister_НастройкиТестДрайва {
    Period: string;
    Модель_Key: string;
    ПродолжительностьЭксплуатации: number | null;
    МаксимальныйПробег: string | null;
    АнкетаПредварительная_Key: string | null;
    АнкетаИтоговая_Key: string | null;
    СрокПоставки: number | null;
    Модель: Catalog_Модели | null | DeferredContent;
    АнкетаПредварительная: Catalog_ТиповыеАнкеты | null | DeferredContent;
    АнкетаИтоговая: Catalog_ТиповыеАнкеты | null | DeferredContent;
}
export interface InformationRegister_НоменклатураПрименяемость {
    Номенклатура_Key: string;
    Модель_Key: string;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
}
export interface InformationRegister_НомераЛистовКассовойКниги {
    Period: string;
    КассаКомпании_Key: string;
    НомерЛиста: number | null;
    КассаКомпании: Catalog_КассыКомпании | null | DeferredContent;
}
export interface InformationRegister_ОбменСAudaPadWeb {
    Period: string;
    Автор_Key: string;
    ЗаказНаряд_Key: string;
    ИдентификаторДела: string;
    ИдентификаторЗадания: string;
    Калькуляция_Base64Data: string | null;
    ПолучательАХ: string | null;
    Калькуляция_Type: string | null;
    Калькуляция: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
}
export interface InformationRegister_ОбъектыДляЗамены {
    ИдентификаторЗаменяемого: string;
    ИдентификаторЗаменителя: string | null;
    Автор_Key: string | null;
    Автор: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ОписаниеПовреждений {
    Объект_Key: string;
    GUIDПовреждения: string;
    ТипПовреждения: string | null;
    ОписаниеПовреждения: string | null;
    ИдентификаторКартинки: string | null;
    НомерПовреждения: number | null;
    Объект: Document_ЗаявкаНаРемонт | null | DeferredContent;
}
export interface InformationRegister_ОчередьПечатиДокументовМобильногоКлиента {
    УзелОбмена_Key: string;
    Документ: string;
    ПечатнаяФорма: string;
    Пользователь_Key: string;
    Документ_Type: string;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_СтатусыЗагрузкиВыгрузкиОбъектов {
    Объект: string;
    ВидСтатуса: string;
    Статус: string | null;
    ИсточникПриемник: string | null;
    Объект_Type: string;
}
export interface InformationRegister_ПараметрыОбменаДанными {
    УзелИБ_Key: string;
    НастройкаОбменаДанными_Key: string;
    ДатаПоследнейЗагрузки: string | null;
    ДатаПоследнейВыгрузки: string | null;
    РезультатПоследнейЗагрузки: boolean | null;
    РезультатПоследнейВыгрузки: boolean | null;
    ДатаПоследнейУдачнойЗагрузки: string | null;
    ДатаПоследнейУдачнойВыгрузки: string | null;
    ИмяФайлаПоследнейЗагрузки: string | null;
    ИмяФайлаПоследнейВыгрузки: string | null;
    РазмерФайлаПоследнейЗагрузки: string | null;
    РазмерФайлаПоследнейВыгрузки: string | null;
    КомментарийВыгрузка: string | null;
    КомментарийЗагрузка: string | null;
    УзелИБ: Catalog_СтруктураИнформационныхБаз | null | DeferredContent;
    НастройкаОбменаДанными: Catalog_НастройкиДоставкиСообщений | null | DeferredContent;
}
export interface InformationRegister_ПользователиMicroCat {
    Пользователь_Key: string;
    Логин: string | null;
    Пароль: string | null;
    ПараметрыПользователя_Base64Data: string | null;
    ПараметрыПользователя_Type: string | null;
    ПараметрыПользователя: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовЖурналЗагрузки {
    Period: string;
    ПрайсЛист_Key: string;
    Статус: string | null;
    СтрокаПодключения: string | null;
    ДатаФайла: string | null;
    ХешФайла: string | null;
    Примечание: string | null;
    ЛогЗагрузки_Base64Data: string | null;
    ИнформацияОЗагрузке_Base64Data: string | null;
    ИдентификаторФоновогоЗадания: string | null;
    Автор: string | null;
    ЛогЗагрузки_Type: string | null;
    ИнформацияОЗагрузке_Type: string | null;
    Автор_Type: string | null;
    ЛогЗагрузки: string | null;
    ИнформацияОЗагрузке: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
}
export interface InformationRegister_ПорядокЗакрытияБалансовыхСтатей {
    Статья_Key: string;
    Порядок: number | null;
    Статья: Catalog_СтатьиДоходовИРасходов | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовАвтообновление {
    ПрайсЛист_Key: string;
    ИспользоватьАвтозагрузку: boolean | null;
    ДатаФайла: string | null;
    ХешФайла: string | null;
    ИспользоватьАвтообновление: boolean | null;
    НастройкаКаталогов_Base64Data: string | null;
    НастройкаТранспорта_Base64Data: string | null;
    ПериодичностьПроверкиНовыхДанных: number | null;
    ИнтервалПроверкиНачало: number | null;
    ИнтервалПроверкиКонец: number | null;
    ДатаСледующейПроверки: string | null;
    НастройкаКаталогов_Type: string | null;
    НастройкаТранспорта_Type: string | null;
    НастройкаКаталогов: string | null;
    НастройкаТранспорта: string | null;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовНедоступныеЗаписи {
    ПрайсЛист_Key: string;
    ДатаЗаписи: string;
    ПрайсЛист: Catalog_ПрайсЛистыКонтрагентов | null | DeferredContent;
}
export interface InformationRegister_ПрименяемостьДополнительныхПредложенийПоМоделям {
    ДополнительноеПредложение_Key: string;
    Модель_Key: string;
    GUID: string;
    Используется: boolean | null;
    ДополнительноеПредложение: Catalog_Автоработы | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
}
export interface InformationRegister_РасширениеПравДоступа {
    Пользователь: string;
    Право_Key: string;
    Объект: string;
    Значение: string | null;
    Пользователь_Type: string;
    Значение_Type: string | null;
}
export interface InformationRegister_РегистрацияЗвонковИКонтактов {
    Автор_Key: string;
    ДатаДень: string;
    ДатаВремя: string;
    Сотрудник_Key: string;
    Клиент: string;
    Организация_Key: string | null;
    Подразделение_Key: string | null;
    Модель_Key: string | null;
    ВидКонтакта: string | null;
    Реклама_Key: string | null;
    ВторичныйКонтакт: boolean | null;
    ЮридическоеЛицо: boolean | null;
    Примечание: string | null;
    ПредметОбращения_Key: string | null;
    Участник_Key: string | null;
    КодРегиона: string | null;
    КодГорода: string | null;
    НомерТелефона: string | null;
    ВнутреннийНомер: string | null;
    ПредставлениеТелефона: string | null;
    ВидТелефона_Key: string | null;
    ДокументСобытие_Key: string | null;
    Клиент_Type: string;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    Организация: Catalog_Организации | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    Реклама: Catalog_ИсточникиИнформации | null | DeferredContent;
    ПредметОбращения: Catalog_ПредметыОбращения | null | DeferredContent;
    Участник: Catalog_Сотрудники | null | DeferredContent;
    ВидТелефона: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
    ДокументСобытие: Document_Событие | null | DeferredContent;
}
export interface InformationRegister_РекомендацииПоАвтомобилю {
    Period: string;
    Автомобиль_Key: string;
    Рекомендация: string;
    Комментарий: string;
    Количество: string | null;
    ЗаявкаНаРемонт_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ПричинаОтказа_Key: string | null;
    ДатаВыполнения: string | null;
    Автор_Key: string | null;
    Исполнитель_Key: string | null;
    Выполнена: boolean | null;
    ДатаАктуальности: string | null;
    Рекомендация_Type: string;
    Автомобиль: Catalog_Автомобили | null | DeferredContent;
    ЗаявкаНаРемонт: Document_ЗаявкаНаРемонт | null | DeferredContent;
    ЗаказНаряд: Document_ЗаказНаряд | null | DeferredContent;
    ПричинаОтказа: Catalog_ПричиныОтказаОтОбслуживания | null | DeferredContent;
    Автор: Catalog_Пользователи | null | DeferredContent;
    Исполнитель: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_СведенияКомпании {
    Period: string;
    Организация: string;
    Объект: string;
    Значение: string | null;
    Организация_Type: string;
    Значение_Type: string | null;
}
export interface InformationRegister_СведенияОСотрудниках {
    Period: string;
    Сотрудник_Key: string;
    Подразделение_Key: string;
    Должность_Key: string;
    НачислениеУдержание_Key: string;
    БазоваяСумма: string | null;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    Должность: Catalog_Должности | null | DeferredContent;
}
export interface InformationRegister_СвязаннаяНоменклатура {
    Номенклатура_Key: string;
    СвязаннаяНоменклатура_Key: string;
    Модель_Key: string;
    ВариантКомплектации_Key: string;
    Количество: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    СвязаннаяНоменклатура: Catalog_Номенклатура | null | DeferredContent;
    Модель: Catalog_Модели | null | DeferredContent;
    ВариантКомплектации: Catalog_ВариантыКомплектации | null | DeferredContent;
}
export interface InformationRegister_СегментацияКлиентов {
    Period: string;
    Клиент_Key: string;
    СегментКлиента_Key: string;
    Принажлежность: boolean | null;
    Клиент: Catalog_Контрагенты | null | DeferredContent;
    СегментКлиента: Catalog_СегментыКлиентов | null | DeferredContent;
}
export interface InformationRegister_СкидкиСтроки {
    Period: string;
    Подразделение_Key: string;
    РучнаяСкидка: boolean;
    Объект: string;
    НачВремя: string;
    КонВремя: string;
    ДниНедели: string;
    ЭтоПодарок: boolean;
    ДисконтнаяКарта_Key: string;
    ОтСуммыНакопленияНаКарте: string;
    ЗалОбслуживания_Key: string;
    Свойство: string;
    ОтСуммыСтроки: string;
    ОтКоличества: string;
    Правило: string;
    Скидка_Key: string;
    СкидкаНаТовары: boolean;
    СкидкаНаРаботы: boolean;
    ЗначениеСкидки: string | null;
    Действует: boolean | null;
    СпособВычисления: string | null;
    ФлагВытеснения: boolean | null;
    ВидПрайсЛистаПодарка_Key: string | null;
    МаксимальнаяСуммаПодарка: string | null;
    МоментИзменения: string | null;
    ИдентификаторСкидки: string | null;
    РегистраторСкидки_Key: string | null;
    Объект_Type: string;
    Свойство_Type: string;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ДисконтнаяКарта: Catalog_Карточки | null | DeferredContent;
    ЗалОбслуживания: Catalog_СкладыКомпании | null | DeferredContent;
    Скидка: Catalog_ТипыСкидок | null | DeferredContent;
    ВидПрайсЛистаПодарка: Catalog_ВидыПрайсЛистов | null | DeferredContent;
    РегистраторСкидки: Document_НазначениеСкидокСтроки | null | DeferredContent;
}
export interface InformationRegister_СкидкиШапки {
    Period: string;
    Подразделение_Key: string;
    РучнаяСкидка: boolean;
    НачВремя: string;
    КонВремя: string;
    ДниНедели: string;
    ЭтоПодарок: boolean;
    ДисконтнаяКарта_Key: string;
    ОтСуммыНакопленияНаКарте: string;
    ЗалОбслуживания_Key: string;
    Свойство: string;
    ОтСуммыЧека: string;
    Скидка_Key: string;
    СкидкаНаТовары: boolean;
    СкидкаНаРаботы: boolean;
    ЗначениеСкидки: string | null;
    Действует: boolean | null;
    СпособВычисления: string | null;
    ФлагВытеснения: boolean | null;
    ВидПрайсЛистаПодарка_Key: string | null;
    МаксимальнаяСуммаПодарка: string | null;
    МоментИзменения: string | null;
    ИдентификаторСкидки: string | null;
    РегистраторСкидки_Key: string | null;
    Свойство_Type: string;
    Подразделение: Catalog_ПодразделенияКомпании | null | DeferredContent;
    ДисконтнаяКарта: Catalog_Карточки | null | DeferredContent;
    ЗалОбслуживания: Catalog_СкладыКомпании | null | DeferredContent;
    Скидка: Catalog_ТипыСкидок | null | DeferredContent;
    ВидПрайсЛистаПодарка: Catalog_ВидыПрайсЛистов | null | DeferredContent;
    РегистраторСкидки: Document_НазначениеСкидокШапки | null | DeferredContent;
}
export interface InformationRegister_смсСостоянияСообщений {
    Сообщение_Key: string;
    НомерСтрокиДокумента: string;
    GUID: string | null;
    Статус: string | null;
    ОписаниеОшибки: string | null;
    Сообщение: Document_SMS | null | DeferredContent;
}
export interface InformationRegister_СоответствиеЗначенийАвтоОбъявлений {
    СервисАвтоОбъявлений: string;
    ЗначениеРеквизитаОбъявления: string;
    ЗначениеРеквизитаАльфаАвто: string;
    РеквизитСервиса: string;
    ЗначениеРеквизитаАльфаАвто_Type: string;
}
export interface InformationRegister_СоставCheckList {
    Модель_Key: string;
    CheckList_Key: string;
    GUID: string;
    Порядок: number | null;
    Модель: Catalog_Модели | null | DeferredContent;
    CheckList: Catalog_CheckList | null | DeferredContent;
}
export interface InformationRegister_СтатусыСообщений {
    ТипСообщения: string;
    GUID: string;
    Документ_Key: string;
    Статус: string | null;
    СтатусСтрокой: string | null;
    Статус_Type: string | null;
    Документ: Document_Событие | null | DeferredContent;
}
export interface InformationRegister_сфпЗаписиТелефонныхПереговоров {
    ИдентификаторЗвонка: string;
    ИдентификаторЗаписи: string;
    НачалоЗаписи: string | null;
    Пользователь_Key: string | null;
    НомерВнТелефона: string | null;
    Контакт: string | null;
    НомерТелефона: string | null;
    ПродолжительностьЗаписи: string | null;
    ИмяЛинии: string | null;
    Контакт_Type: string | null;
    Пользователь: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_сфпИсторияЗвонков {
    ДатаНачала: string;
    НомерТелефона: string;
    Звонок_Key: string;
    ВнутреннийНомер: string | null;
    Входящий: boolean | null;
    ДатаОкончания: string | null;
    ДатаОтвета: string | null;
    ИдентификаторЗаписи: string | null;
    ИдентификаторЗвонка: string | null;
    АбонентКонтакт: string | null;
    Ответственный_Key: string | null;
    АбонентКонтакт_Type: string | null;
    Звонок: Document_ТелефонныйЗвонок | null | DeferredContent;
    Ответственный: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister_ТоварыВОборудовании {
    ГруппаТоваров_Key: string;
    Номенклатура_Key: string;
    НомерЯчейки: string | null;
    МоментИзменения: string | null;
    ГруппаТоваров: Catalog_ГруппыТоваровОборудования | null | DeferredContent;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
}
export interface InformationRegister_УРВ_ФактическоеВремяРабот {
    ЗаказНаряд: string;
    РабочееМесто_Key: string;
    Работа: string;
    Сотрудник_Key: string;
    ПакетРабот: string;
    Время: string | null;
    ЗаказНаряд_Type: string;
    Работа_Type: string;
    РабочееМесто: Catalog_Цеха | null | DeferredContent;
    Сотрудник: Catalog_Сотрудники | null | DeferredContent;
}
export interface InformationRegister_УтверждениеДокументов {
    Объект: string;
    Право_Key: string;
    СтатусДокумента: string;
    Использование: boolean | null;
    Объект_Type: string;
}
export interface InformationRegister__ЛВГ_СборкаЗаказов {
    РасходныйСкладскойОрдер_Key: string;
    Склад_Key: string;
    Менеджер_Key: string;
    _ЛВГ_ЗаказСобран_Key: string;
    Кладовщик_Key: string;
    ФактОтгрузки: string;
    НачалоСборки: string | null;
    ОкончаниеСборки: string | null;
    Отгрузка: string | null;
    ВремениНаСборкуПотрачено: string | null;
    ПредставлениеВремениСборки: string | null;
    ФактОтгрузки_Type: string;
    РасходныйСкладскойОрдер: Document_РасходныйСкладскойОрдер | null | DeferredContent;
    Склад: Catalog_СкладыКомпании | null | DeferredContent;
    Менеджер: Catalog_Пользователи | null | DeferredContent;
    _ЛВГ_ЗаказСобран: Document__ЛВГ_ЗаказСобран | null | DeferredContent;
    Кладовщик: Catalog_Пользователи | null | DeferredContent;
}
export interface InformationRegister__ЛВГ_НомераДокументов {
    Period: string;
    Документ: string;
    ПодразделенияКомпании_Key: string;
    НомерДокумента: string | null;
    ПодразделенияКомпании: Catalog_ПодразделенияКомпании | null | DeferredContent;
}
export interface InformationRegister__ЕТС_ВосстановлениеПоследовательности {
    ДокументСсылка: string;
    Пометка: boolean | null;
    Ошибка: string | null;
    ДокументСсылка_Type: string;
}
export interface InformationRegister_ШтрихКоды {
    ШтрихКод: string;
    Объект: string;
    ЕдиницаИзмерения_Key: string;
    ХарактеристикаНоменклатуры_Key: string;
    Запрет: boolean | null;
    GTIN: boolean | null;
    Объект_Type: string;
    ЕдиницаИзмерения: Catalog_ЕдиницыИзмерения | null | DeferredContent;
    ХарактеристикаНоменклатуры: Catalog_ХарактеристикиНоменклатуры | null | DeferredContent;
}
export interface InformationRegister_ЯчейкиХраненияПоУмолчанию {
    Номенклатура_Key: string;
    СкладКомпании_Key: string;
    ЯчейкаХранения_Key: string | null;
    Номенклатура: Catalog_Номенклатура | null | DeferredContent;
    СкладКомпании: Catalog_СкладыКомпании | null | DeferredContent;
    ЯчейкаХранения: Catalog_ЯчейкиХранения | null | DeferredContent;
}
export interface InformationRegister_АйТи_ЖурналРассылки {
    Period: string;
    Контрагент_Key: string;
    Акт_Key: string;
    ВидПочты_Key: string;
    EMail: string | null;
    Статус: string | null;
    Описание: string | null;
    Контрагент: Catalog_Контрагенты | null | DeferredContent;
    Акт: Document_АктСверкиВзаиморасчетов | null | DeferredContent;
    ВидПочты: Catalog_ВидыКонтактнойИнформации | null | DeferredContent;
}
export interface Constant_сфпСтрокаПодключенияИстории {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ОграничениеОтгрузкиПоДолгам {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпCLONServerPort {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_НомерРелизаКонфигурации {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ОсновнаяЕдиницаРазмерности {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
}
export interface Constant_сфпИспользоватьВнутреннийНомерИзКИПользователя {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_смсПроксиПорт {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпОповещатьОПропущенныхЗвонках {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_CRM_Порт {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ПрефиксШтучногоШК {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_смсПолучатьТолькоПолныеСообщения {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_SMSНомерОтправителя {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_CRM_КодГорода {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьСофтФон {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_ПарольАдминистратораКластера {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_НомерПортаПодключенияКАгенту {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ВалютаНакопительныхСумм {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_Валюты | null | DeferredContent;
}
export interface Constant_ИмяАдминистратораИБ {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсНачалоПериодаЗапрета {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ПартияТоваровОтрицательныхОстатков {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Document_ПоступлениеТоваров | null | DeferredContent;
}
export interface Constant_ОсновнаяЕдиницаИзмеренияМассы {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
}
export interface Constant_сфпCLONServerIP {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсНеОтправлятьSMS {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьСпрут7 {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьРегламентноеЗаданиеТелефонныхКниг {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпКоличествоВзаимодействийДляМаршрутизации {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_сфпЛогинCoMagic {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant__ЛВГ_ОтправлятьСтатусыЗаказовНаСайт {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпМинимальнаяДлинаВнутреннихНомеров {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_сфпОграничениеНаПросмотрТелефонныхЗвонков {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпПользовательДляОповещений {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_Пользователи | null | DeferredContent;
}
export interface Constant_ТаймаутЗавершенияРаботыПользователей {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant__ЛВГ_НеПроводитьРезервыПриПеремещении {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_CRM_МаксимальнаяДлинаВнутреннегоНомера {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_CRM_КодСтраны {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_CRM_ИспользуемыйСофтФон {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ВалютаУправленческогоУчетаКомпании {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_Валюты | null | DeferredContent;
}
export interface Constant_ИмяАдминистратораСервера {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_CRM_ИмяСервера {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ИнтервалПроверкиНапоминаний {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_CRM_КоличествоХранимыхЦифрТелефона {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_CRM_ПрефиксВыходаВГород {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_CRM_ПрефиксВыходаНаМежгород {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_CRM_ПрефиксВыходаНаМеждународную {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ИсполняемыйФайлКлиентаНаСервере {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ВалютаРегламентированногоУчетаОрганизаций {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_Валюты | null | DeferredContent;
}
export interface Constant_ДнейДоОкончанияДействияКлюча {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ИмяАдминистратораКластера {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ИнтервалПроверкиЗаданий {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_КодДоступаКлючаЗащиты {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_КодРазрешенияВходаПриБлокировке {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ОсновнаяЕдиницаИзмеренияКоличества {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_КлассификаторЕдиницИзмерения | null | DeferredContent;
}
export interface Constant_ПарольАдминистратораИБ {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ПарольАдминистратораСервера {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ПарольАдминистрированияСервера {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ПериодНакопительныхСкидок {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_ПрефиксВесовогоШК {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_СерверЛицензирования {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_СлужебныйКаталогРегламентныхОпераций {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсИмяПользователя {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсИмяПользователяПоУмолчанию {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсКонецПериодаЗапрета {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсПарольПользователя {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсПроксиПароль {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсПроксиПользователь {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсПроксиСервер {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_смсРоботРегламентныхЗаданий {
    Value_Key: string | null;
    SurrogateKey: number;
    Value: Catalog_Пользователи | null | DeferredContent;
}
export interface Constant_смсСрокЖизниSMS {
    Value: number | null;
    SurrogateKey: number;
}
export interface Constant_СообщениеОБлокировкеБазы {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_СпособВеденияБаланса {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_СтратегияСписанияПартийТоваровПоДатам {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_СтратегияСписанияПартийТоваровПоСтатусам {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпCLONServerLogin {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпCLONServerPassword {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпCLONType {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпДатаИсторииЗвонков {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпДействиеПриОшибкеЗагрузкиИсторииЗвонков {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпДополнительнаяИнформацияКонтактов {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпИдентификаторМаршрутизации {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьCLON {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьCoMagic {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьSMS {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьЗаписьПереговоров {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьИсториюЗвонков {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпПарольCoMagic {
    Value: string | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьМаршрутизацию {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface Constant_сфпИспользоватьРегламентноеЗаданиеИсторииЗвонков {
    Value: boolean | null;
    SurrogateKey: number;
}
export interface TypeDescription {
    Types: Array<string>;
    NumberQualifiers: NumberQualifiers;
    StringQualifiers: StringQualifiers;
    DateQualifiers: DateQualifiers;
    BinaryDataQualifiers: BinaryDataQualifiers;
}
export interface NumberQualifiers {
    AllowedSign: string;
    Digits: number;
    FractionDigits: number;
}
export interface StringQualifiers {
    AllowedLength: string;
    Length: string;
}
export interface DateQualifiers {
    DateFractions: string;
}
export interface BinaryDataQualifiers {
    AllowedLength: string;
    Length: string;
}
export interface PointInTime {
    Ref: string;
    Date: string;
}
export interface AccumulationRegister_ТоварыВПроизводстве_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ТоварыВПроизводстве_Balance {
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаНДСBalance: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ТоварыВПроизводстве_Turnover {
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ТоварыВПроизводстве_BalanceAndTurnover {
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаНДСOpeningBalance: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаНДСClosingBalance: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПоставщикам_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Заказано: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыПоставщикам_Balance {
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказаноBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
}
export interface AccumulationRegister_ЗаказыПоставщикам_Turnover {
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ЗаказаноTurnover: string | null;
    ЗаказаноReceipt: string | null;
    ЗаказаноExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПоставщикам_BalanceAndTurnover {
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ЗаказаноOpeningBalance: string | null;
    ЗаказаноTurnover: string | null;
    ЗаказаноReceipt: string | null;
    ЗаказаноExpense: string | null;
    ЗаказаноClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилей_Balance {
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаНДСBalance: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилей_Turnover {
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилей_BalanceAndTurnover {
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаНДСOpeningBalance: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаНДСClosingBalance: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БюджетДоходовИРасходов_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    СуммаДоходУпр: string | null;
    СуммаРасходУпр: string | null;
    СуммаДоходРег: string | null;
    СуммаРасходРег: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетДоходовИРасходов_Turnover {
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаДоходУпрTurnover: string | null;
    СуммаРасходУпрTurnover: string | null;
    СуммаДоходРегTurnover: string | null;
    СуммаРасходРегTurnover: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_КомплектацияАвтомобилей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаУпр: string | null;
    СуммаПродажи: string | null;
    СуммаПродажиУпр: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Recorder_Type: string;
    Номенклатура_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_КомплектацияАвтомобилей_Balance {
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаНДСBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаПродажиBalance: string | null;
    СуммаПродажиУпрBalance: string | null;
    Номенклатура_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_КомплектацияАвтомобилей_Turnover {
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаПродажиTurnover: string | null;
    СуммаПродажиReceipt: string | null;
    СуммаПродажиExpense: string | null;
    СуммаПродажиУпрTurnover: string | null;
    СуммаПродажиУпрReceipt: string | null;
    СуммаПродажиУпрExpense: string | null;
    Номенклатура_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_КомплектацияАвтомобилей_BalanceAndTurnover {
    Автомобиль_Key: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаНДСOpeningBalance: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаНДСClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаПродажиOpeningBalance: string | null;
    СуммаПродажиTurnover: string | null;
    СуммаПродажиReceipt: string | null;
    СуммаПродажиExpense: string | null;
    СуммаПродажиClosingBalance: string | null;
    СуммаПродажиУпрOpeningBalance: string | null;
    СуммаПродажиУпрTurnover: string | null;
    СуммаПродажиУпрReceipt: string | null;
    СуммаПродажиУпрExpense: string | null;
    СуммаПродажиУпрClosingBalance: string | null;
    Номенклатура_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыРаспределение_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказПокупателя: string | null;
    ЗаказПоставщика: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    ЗаказПокупателя_Type: string | null;
    ЗаказПоставщика_Type: string | null;
}
export interface AccumulationRegister_ЗаказыРаспределение_Balance {
    ЗаказПокупателя: string | null;
    ЗаказПоставщика: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КоличествоBalance: string | null;
    ЗаказПокупателя_Type: string | null;
    ЗаказПоставщика_Type: string | null;
}
export interface AccumulationRegister_ЗаказыРаспределение_Turnover {
    ЗаказПокупателя: string | null;
    ЗаказПоставщика: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    ЗаказПокупателя_Type: string | null;
    ЗаказПоставщика_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыРаспределение_BalanceAndTurnover {
    ЗаказПокупателя: string | null;
    ЗаказПоставщика: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    ЗаказПокупателя_Type: string | null;
    ЗаказПоставщика_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровКомпании_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    СкладКомпании_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    СуммаРозн: string | null;
    ХозОперация_Key: string | null;
    КоличествоПереоценки: string | null;
    Цена: string | null;
    Контрагент: string | null;
    СуммаСкидки: string | null;
    Recorder_Type: string;
    Контрагент_Type: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровКомпании_Balance {
    Номенклатура_Key: string | null;
    СкладКомпании_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КоличествоBalance: string | null;
    РезервBalance: string | null;
    СуммаРознBalance: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровКомпании_Turnover {
    Номенклатура_Key: string | null;
    СкладКомпании_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    СуммаРознTurnover: string | null;
    СуммаРознReceipt: string | null;
    СуммаРознExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровКомпании_BalanceAndTurnover {
    Номенклатура_Key: string | null;
    СкладКомпании_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    РезервOpeningBalance: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    РезервClosingBalance: string | null;
    СуммаРознOpeningBalance: string | null;
    СуммаРознTurnover: string | null;
    СуммаРознReceipt: string | null;
    СуммаРознExpense: string | null;
    СуммаРознClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_КассыККМ_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    КассаККМ_Key: string | null;
    СпособОплаты_Key: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_КассыККМ_Balance {
    КассаККМ_Key: string | null;
    СпособОплаты_Key: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
}
export interface AccumulationRegister_КассыККМ_Turnover {
    КассаККМ_Key: string | null;
    СпособОплаты_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_КассыККМ_BalanceAndTurnover {
    КассаККМ_Key: string | null;
    СпособОплаты_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface InformationRegister_ДопроведениеПоПартиям_RowType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string;
    Recorder_Type: string;
}
export interface InformationRegister_ЦеныОпций_RowType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Модель_Key: string;
    ВариантКомплектации_Key: string;
    Опция_Key: string;
    Цена: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_етс_ДоступностьТоваров_RowType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Номенклатура_Key: string | null;
    ЧасовРаботы: number | null;
    ЧасовДоступно: string | null;
    Реализовано: string | null;
}
export interface AccumulationRegister_етс_ДоступностьТоваров_Turnover {
    Номенклатура_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder_Key: string | null;
    LineNumber: string | null;
    ЧасовРаботыTurnover: string | null;
    ЧасовДоступноTurnover: string | null;
    РеализованоTurnover: string | null;
}
export interface AccumulationRegister_БюджетПродаж_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Номенклатура: string | null;
    ХозОперация_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СебестоимостьУпр: string | null;
    Recorder_Type: string;
    Номенклатура_Type: string | null;
}
export interface AccumulationRegister_БюджетПродаж_Turnover {
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Номенклатура: string | null;
    ХозОперация_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    СуммаРегTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СуммаНДСTurnover: string | null;
    СебестоимостьУпрTurnover: string | null;
    Номенклатура_Type: string | null;
    Recorder_Type: string | null;
}
export interface InformationRegister_СтатутсыЗаказовССайта_AlfaAvto1C_ru_RowType {
    Recorder_Key: string | null;
    LineNumber: string | null;
    Active: boolean | null;
    ЗаказПокупателяССайта_Key: string;
    Номенклатура_Key: string;
    ИдентификаторСтроки: string;
    Статус_Key: string | null;
}
export interface AccumulationRegister__ЛВГ_ТюменскийТовар_RowType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
}
export interface AccumulationRegister__ЛВГ_ТюменскийТовар_Turnover {
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder_Key: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
}
export interface AccumulationRegister_АвтомобилиДляТестДрайва_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ПодразделениеКомпании_Key: string | null;
    Модель_Key: string | null;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    Количество: number | null;
    МаксимальныйПробег: string | null;
    МаксимальнаяПродолжительностьЭксплуатации: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_АвтомобилиДляТестДрайва_Balance {
    ПодразделениеКомпании_Key: string | null;
    Модель_Key: string | null;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    КоличествоBalance: string | null;
}
export interface AccumulationRegister_АвтомобилиДляТестДрайва_Turnover {
    ПодразделениеКомпании_Key: string | null;
    Модель_Key: string | null;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_АвтомобилиДляТестДрайва_BalanceAndTurnover {
    ПодразделениеКомпании_Key: string | null;
    Модель_Key: string | null;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_АвтомобилиОтданные_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СуммаСебестоимостиУпр: string | null;
    СуммаСебестоимостиРегл: string | null;
    ХозОперация_Key: string | null;
    СуммаПродажи: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_АвтомобилиОтданные_Balance {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаНДСBalance: string | null;
    СуммаСебестоимостиУпрBalance: string | null;
    СуммаСебестоимостиРеглBalance: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_АвтомобилиОтданные_Turnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаСебестоимостиУпрTurnover: string | null;
    СуммаСебестоимостиУпрReceipt: string | null;
    СуммаСебестоимостиУпрExpense: string | null;
    СуммаСебестоимостиРеглTurnover: string | null;
    СуммаСебестоимостиРеглReceipt: string | null;
    СуммаСебестоимостиРеглExpense: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_АвтомобилиОтданные_BalanceAndTurnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаНДСOpeningBalance: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаНДСClosingBalance: string | null;
    СуммаСебестоимостиУпрOpeningBalance: string | null;
    СуммаСебестоимостиУпрTurnover: string | null;
    СуммаСебестоимостиУпрReceipt: string | null;
    СуммаСебестоимостиУпрExpense: string | null;
    СуммаСебестоимостиУпрClosingBalance: string | null;
    СуммаСебестоимостиРеглOpeningBalance: string | null;
    СуммаСебестоимостиРеглTurnover: string | null;
    СуммаСебестоимостиРеглReceipt: string | null;
    СуммаСебестоимостиРеглExpense: string | null;
    СуммаСебестоимостиРеглClosingBalance: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БонусныеБаллы_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    БонуснаяКарта_Key: string | null;
    ДатаСписанияБонусов: string | null;
    Количество: string | null;
    КоличествоКНачислению: string | null;
    ХозОперация_Key: string | null;
    БонуснаяПрограмма_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_БонусныеБаллы_Balance {
    БонуснаяКарта_Key: string | null;
    ДатаСписанияБонусов: string | null;
    КоличествоBalance: string | null;
    КоличествоКНачислениюBalance: string | null;
}
export interface AccumulationRegister_БонусныеБаллы_Turnover {
    БонуснаяКарта_Key: string | null;
    ДатаСписанияБонусов: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоКНачислениюTurnover: string | null;
    КоличествоКНачислениюReceipt: string | null;
    КоличествоКНачислениюExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БонусныеБаллы_BalanceAndTurnover {
    БонуснаяКарта_Key: string | null;
    ДатаСписанияБонусов: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    КоличествоКНачислениюOpeningBalance: string | null;
    КоличествоКНачислениюTurnover: string | null;
    КоличествоКНачислениюReceipt: string | null;
    КоличествоКНачислениюExpense: string | null;
    КоличествоКНачислениюClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БюджетДДС_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СтатьяДДС_Key: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетДДС_Turnover {
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    СтатьяДДС_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаРегTurnover: string | null;
    СуммаУпрTurnover: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БюджетЗакупок_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Номенклатура: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    Recorder_Type: string;
    Номенклатура_Type: string | null;
}
export interface AccumulationRegister_БюджетЗакупок_Turnover {
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Номенклатура: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    СуммаРегTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СуммаНДСTurnover: string | null;
    Номенклатура_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БюджетЗакупокАвтомобилей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ХозОперация_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетЗакупокАвтомобилей_Turnover {
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ХозОперация_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    СуммаРегTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СуммаНДСTurnover: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БюджетОказанияУслугПоАвтоработам_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Авторабота_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетОказанияУслугПоАвтоработам_Turnover {
    СценарийПланирования_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Авторабота_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    СуммаРегTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СуммаНДСTurnover: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_БюджетПродажАвтомобилей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ХозОперация_Key: string | null;
    Количество: string | null;
    СуммаРег: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СебестоимостьУпр: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_БюджетПродажАвтомобилей_Turnover {
    ПодразделениеКомпании_Key: string | null;
    СценарийПланирования_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ХозОперация_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    СуммаРегTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СуммаНДСTurnover: string | null;
    СебестоимостьУпрTurnover: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ВзаиморасчетыКомпании_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаБаз: string | null;
    ХозОперация_Key: string | null;
    ВидОперации: string | null;
    Recorder_Type: string;
    Сделка_Type: string | null;
}
export interface AccumulationRegister_ВзаиморасчетыКомпании_Balance {
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаБазBalance: string | null;
    Сделка_Type: string | null;
}
export interface AccumulationRegister_ВзаиморасчетыКомпании_Turnover {
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаБазTurnover: string | null;
    СуммаБазReceipt: string | null;
    СуммаБазExpense: string | null;
    Сделка_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ВзаиморасчетыКомпании_BalanceAndTurnover {
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаБазOpeningBalance: string | null;
    СуммаБазTurnover: string | null;
    СуммаБазReceipt: string | null;
    СуммаБазExpense: string | null;
    СуммаБазClosingBalance: string | null;
    Сделка_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ВыработкаСотрудников_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Сотрудник_Key: string | null;
    Работа_Key: string | null;
    ВидРемонта_Key: string | null;
    Цех_Key: string | null;
    Автомобиль_Key: string | null;
    ДокументПродажи_Key: string | null;
    Количество: string | null;
    КоличествоНормочасов: string | null;
    СуммаУпр: string | null;
    СуммаУпрСоСкидкой: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ВыработкаСотрудников_Turnover {
    Сотрудник_Key: string | null;
    Работа_Key: string | null;
    ВидРемонта_Key: string | null;
    Цех_Key: string | null;
    Автомобиль_Key: string | null;
    ДокументПродажи_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоНормочасовTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрСоСкидкойTurnover: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ГТДПартийТоваровКомпании_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ГТДПартийТоваровКомпании_Balance {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ГТДПартийТоваровКомпании_Turnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ГТДПартийТоваровКомпании_BalanceAndTurnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ДенежныеСредстваКомпании_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    СтатьяДДС_Key: string | null;
    Recorder_Type: string;
    СтруктурнаяЕдиница_Type: string | null;
}
export interface AccumulationRegister_ДенежныеСредстваКомпании_Balance {
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СтруктурнаяЕдиница_Type: string | null;
}
export interface AccumulationRegister_ДенежныеСредстваКомпании_Turnover {
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СтруктурнаяЕдиница_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ДенежныеСредстваКомпании_BalanceAndTurnover {
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СтруктурнаяЕдиница_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ДоходыИРасходы_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СтатьяДоходовИРасходов_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ДоходУпр: string | null;
    РасходУпр: string | null;
    ХозОперация_Key: string | null;
    СтатьяРаспределения_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ДоходыИРасходы_Balance {
    СтатьяДоходовИРасходов_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    ДоходУпрBalance: string | null;
    РасходУпрBalance: string | null;
}
export interface AccumulationRegister_ДоходыИРасходы_Turnover {
    СтатьяДоходовИРасходов_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ДоходУпрTurnover: string | null;
    ДоходУпрReceipt: string | null;
    ДоходУпрExpense: string | null;
    РасходУпрTurnover: string | null;
    РасходУпрReceipt: string | null;
    РасходУпрExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ДоходыИРасходы_BalanceAndTurnover {
    СтатьяДоходовИРасходов_Key: string | null;
    ПодразделениеКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ДоходУпрOpeningBalance: string | null;
    ДоходУпрTurnover: string | null;
    ДоходУпрReceipt: string | null;
    ДоходУпрExpense: string | null;
    ДоходУпрClosingBalance: string | null;
    РасходУпрOpeningBalance: string | null;
    РасходУпрTurnover: string | null;
    РасходУпрReceipt: string | null;
    РасходУпрExpense: string | null;
    РасходУпрClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_Субподряд_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ЗаказНаряд_Key: string | null;
    Работа: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаУпр: string | null;
    Себестоимость: string | null;
    СуммаНДСВходящий: string | null;
    СебестоимостьУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Работа_Type: string | null;
}
export interface AccumulationRegister_Субподряд_Turnover {
    ПодразделениеКомпании_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ЗаказНаряд_Key: string | null;
    Работа: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    СуммаTurnover: string | null;
    СуммаНДСTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СебестоимостьTurnover: string | null;
    СуммаНДСВходящийTurnover: string | null;
    СебестоимостьУпрTurnover: string | null;
    Работа_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыАвтомобилей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    Заказ: string | null;
    Количество: string | null;
    Резерв: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
    Заказ_Type: string | null;
}
export interface AccumulationRegister_ЗаказыАвтомобилей_Balance {
    Автомобиль_Key: string | null;
    Заказ: string | null;
    КоличествоBalance: string | null;
    РезервBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    Заказ_Type: string | null;
}
export interface AccumulationRegister_ЗаказыАвтомобилей_Turnover {
    Автомобиль_Key: string | null;
    Заказ: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    Заказ_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыАвтомобилей_BalanceAndTurnover {
    Автомобиль_Key: string | null;
    Заказ: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    РезервOpeningBalance: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    РезервClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    Заказ_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПокупателей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент: string | null;
    Заказ: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    Заказано: string | null;
    Резерв: string | null;
    РезервСвободный: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    ВидОперации: string | null;
    ИдентификаторЗамены: string | null;
    Recorder_Type: string;
    Контрагент_Type: string | null;
    Заказ_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПокупателей_Balance {
    Контрагент: string | null;
    Заказ: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    ЗаказаноBalance: string | null;
    РезервBalance: string | null;
    РезервСвободныйBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    Контрагент_Type: string | null;
    Заказ_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПокупателей_Turnover {
    Контрагент: string | null;
    Заказ: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ЗаказаноTurnover: string | null;
    ЗаказаноReceipt: string | null;
    ЗаказаноExpense: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    РезервСвободныйTurnover: string | null;
    РезервСвободныйReceipt: string | null;
    РезервСвободныйExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    Контрагент_Type: string | null;
    Заказ_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПокупателей_BalanceAndTurnover {
    Контрагент: string | null;
    Заказ: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ЗаказаноOpeningBalance: string | null;
    ЗаказаноTurnover: string | null;
    ЗаказаноReceipt: string | null;
    ЗаказаноExpense: string | null;
    ЗаказаноClosingBalance: string | null;
    РезервOpeningBalance: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    РезервClosingBalance: string | null;
    РезервСвободныйOpeningBalance: string | null;
    РезервСвободныйTurnover: string | null;
    РезервСвободныйReceipt: string | null;
    РезервСвободныйExpense: string | null;
    РезервСвободныйClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    Контрагент_Type: string | null;
    Заказ_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПоставщикамНаАвтомобили_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Автомобиль_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ЗаказыПоставщикамНаАвтомобили_Balance {
    Автомобиль_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
}
export interface AccumulationRegister_ЗаказыПоставщикамНаАвтомобили_Turnover {
    Автомобиль_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ЗаказыПоставщикамНаАвтомобили_BalanceAndTurnover {
    Автомобиль_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_МаркировкаТоваровВПроизводстве_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_МаркировкаТоваровВПроизводстве_Balance {
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
}
export interface AccumulationRegister_МаркировкаТоваровВПроизводстве_Turnover {
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_МаркировкаТоваровВПроизводстве_BalanceAndTurnover {
    ЗаказНаряд_Key: string | null;
    Цех_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Автомобиль_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад_Balance {
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Автомобиль_Key: string | null;
    КоличествоBalance: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад_Turnover {
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Автомобиль_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиАвтомобилейОрдерныйСклад_BalanceAndTurnover {
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Автомобиль_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровОрдерныйСклад_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    Количество: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ОстаткиТоваровОрдерныйСклад_Balance {
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    КоличествоBalance: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровОрдерныйСклад_Turnover {
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ОстаткиТоваровОрдерныйСклад_BalanceAndTurnover {
    СкладКомпании_Key: string | null;
    Ячейка_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровКомпании_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    ХозОперация_Key: string | null;
    СтавкаНДС_Key: string | null;
    Проект_Key: string | null;
    ДокументПродажи: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
    ДокументПродажи_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровКомпании_Balance {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаНДСBalance: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровКомпании_Turnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровКомпании_BalanceAndTurnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаНДСOpeningBalance: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаНДСClosingBalance: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПлатежныйКалендарь_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    СтатьяДДС_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    Сделка: string | null;
    ДокументПланирования: string | null;
    Поступление: string | null;
    Расход: string | null;
    ПоступлениеФакт: string | null;
    РасходФакт: string | null;
    Recorder_Type: string;
    СтруктурнаяЕдиница_Type: string | null;
    Сделка_Type: string | null;
    ДокументПланирования_Type: string | null;
}
export interface AccumulationRegister_ПлатежныйКалендарь_Turnover {
    Валюта_Key: string | null;
    СтруктурнаяЕдиница: string | null;
    СтатьяДДС_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Проект_Key: string | null;
    Сделка: string | null;
    ДокументПланирования: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ПоступлениеTurnover: string | null;
    РасходTurnover: string | null;
    ПоступлениеФактTurnover: string | null;
    РасходФактTurnover: string | null;
    СтруктурнаяЕдиница_Type: string | null;
    Сделка_Type: string | null;
    ДокументПланирования_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровОтданные_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    СуммаНДС: string | null;
    СуммаСебестоимостиУпр: string | null;
    СуммаСебестоимостиРегл: string | null;
    ХозОперация_Key: string | null;
    СуммаПродажи: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровОтданные_Balance {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаНДСBalance: string | null;
    СуммаСебестоимостиУпрBalance: string | null;
    СуммаСебестоимостиРеглBalance: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровОтданные_Turnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаСебестоимостиУпрTurnover: string | null;
    СуммаСебестоимостиУпрReceipt: string | null;
    СуммаСебестоимостиУпрExpense: string | null;
    СуммаСебестоимостиРеглTurnover: string | null;
    СуммаСебестоимостиРеглReceipt: string | null;
    СуммаСебестоимостиРеглExpense: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПартииТоваровОтданные_BalanceAndTurnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаНДСOpeningBalance: string | null;
    СуммаНДСTurnover: string | null;
    СуммаНДСReceipt: string | null;
    СуммаНДСExpense: string | null;
    СуммаНДСClosingBalance: string | null;
    СуммаСебестоимостиУпрOpeningBalance: string | null;
    СуммаСебестоимостиУпрTurnover: string | null;
    СуммаСебестоимостиУпрReceipt: string | null;
    СуммаСебестоимостиУпрExpense: string | null;
    СуммаСебестоимостиУпрClosingBalance: string | null;
    СуммаСебестоимостиРеглOpeningBalance: string | null;
    СуммаСебестоимостиРеглTurnover: string | null;
    СуммаСебестоимостиРеглReceipt: string | null;
    СуммаСебестоимостиРеглExpense: string | null;
    СуммаСебестоимостиРеглClosingBalance: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_Планирование_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ВидПлана_Key: string | null;
    ВидАналитикиПланирования1: string | null;
    ВидАналитикиПланирования2: string | null;
    ПодразделениеКомпании_Key: string | null;
    ПоказательПлана1: string | null;
    ПоказательПлана2: string | null;
    ПоказательПлана3: string | null;
    ПоказательФакта1: string | null;
    ПоказательФакта2: string | null;
    ПоказательФакта3: string | null;
    ДатаНачала: string | null;
    ДатаКонца: string | null;
    Recorder_Type: string;
    ВидАналитикиПланирования1_Type: string | null;
    ВидАналитикиПланирования2_Type: string | null;
}
export interface AccumulationRegister_Планирование_Turnover {
    ВидПлана_Key: string | null;
    ВидАналитикиПланирования1: string | null;
    ВидАналитикиПланирования2: string | null;
    ПодразделениеКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ПоказательПлана1Turnover: string | null;
    ПоказательПлана2Turnover: string | null;
    ПоказательПлана3Turnover: string | null;
    ПоказательФакта1Turnover: string | null;
    ПоказательФакта2Turnover: string | null;
    ПоказательФакта3Turnover: string | null;
    ВидАналитикиПланирования1_Type: string | null;
    ВидАналитикиПланирования2_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_Продажи_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    Поставщик_Key: string | null;
    Покупатель_Key: string | null;
    СтатусПартии: string | null;
    ХозОперация_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании: string | null;
    СтавкаНДС_Key: string | null;
    Партия: string | null;
    Авторабота_Key: string | null;
    Проект_Key: string | null;
    ГТД_Key: string | null;
    ДокументПродажи: string | null;
    Количество: string | null;
    КоличествоНормочасов: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаУпр: string | null;
    СебестоимостьУпр: string | null;
    Себестоимость: string | null;
    СуммаНДСВходящий: string | null;
    Recorder_Type: string;
    СкладКомпании_Type: string | null;
    Партия_Type: string | null;
    ДокументПродажи_Type: string | null;
}
export interface AccumulationRegister_Продажи_Turnover {
    ПодразделениеКомпании_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    Поставщик_Key: string | null;
    Покупатель_Key: string | null;
    СтатусПартии: string | null;
    ХозОперация_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании: string | null;
    СтавкаНДС_Key: string | null;
    Партия: string | null;
    Авторабота_Key: string | null;
    Проект_Key: string | null;
    ГТД_Key: string | null;
    ДокументПродажи: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоНормочасовTurnover: string | null;
    СуммаTurnover: string | null;
    СуммаНДСTurnover: string | null;
    СуммаСкидкиTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СебестоимостьУпрTurnover: string | null;
    СебестоимостьTurnover: string | null;
    СуммаНДСВходящийTurnover: string | null;
    СкладКомпании_Type: string | null;
    Партия_Type: string | null;
    ДокументПродажи_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПродажиАвтомобилей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string | null;
    Автомобиль_Key: string | null;
    ДокументПродажи: string | null;
    Поставщик_Key: string | null;
    Покупатель_Key: string | null;
    СтатусПартии: string | null;
    ХозОперация_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    СкладКомпании_Key: string | null;
    СтавкаНДС_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаУпр: string | null;
    СебестоимостьУпр: string | null;
    Себестоимость: string | null;
    СуммаНДСВходящий: string | null;
    Recorder_Type: string;
    ДокументПродажи_Type: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_ПродажиАвтомобилей_Turnover {
    ПодразделениеКомпании_Key: string | null;
    Автомобиль_Key: string | null;
    ДокументПродажи: string | null;
    Поставщик_Key: string | null;
    Покупатель_Key: string | null;
    СтатусПартии: string | null;
    ХозОперация_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    СкладКомпании_Key: string | null;
    СтавкаНДС_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    СуммаTurnover: string | null;
    СуммаНДСTurnover: string | null;
    СуммаСкидкиTurnover: string | null;
    СуммаУпрTurnover: string | null;
    СебестоимостьУпрTurnover: string | null;
    СебестоимостьTurnover: string | null;
    СуммаНДСВходящийTurnover: string | null;
    ДокументПродажи_Type: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПрочиеАктивыВЭксплуатации_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ПодразделениеКомпании_Key: string | null;
    МОЛ_Key: string | null;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    Автомобиль_Key: string | null;
    БалансоваяСтоимость: string | null;
    БалансоваяСтоимостьУпр: string | null;
    СуммаАмортизации: string | null;
    СуммаАмортизацииУпр: string | null;
    СуммаОбслуживания: string | null;
    СуммаОбслуживанияУпр: string | null;
    Количество: string | null;
    ТипОбслуживания_Key: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_ПрочиеАктивыВЭксплуатации_Balance {
    ПодразделениеКомпании_Key: string | null;
    МОЛ_Key: string | null;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    Автомобиль_Key: string | null;
    БалансоваяСтоимостьBalance: string | null;
    БалансоваяСтоимостьУпрBalance: string | null;
    СуммаАмортизацииBalance: string | null;
    СуммаАмортизацииУпрBalance: string | null;
    СуммаОбслуживанияBalance: string | null;
    СуммаОбслуживанияУпрBalance: string | null;
    КоличествоBalance: string | null;
}
export interface AccumulationRegister_ПрочиеАктивыВЭксплуатации_Turnover {
    ПодразделениеКомпании_Key: string | null;
    МОЛ_Key: string | null;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    Автомобиль_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    БалансоваяСтоимостьTurnover: string | null;
    БалансоваяСтоимостьReceipt: string | null;
    БалансоваяСтоимостьExpense: string | null;
    БалансоваяСтоимостьУпрTurnover: string | null;
    БалансоваяСтоимостьУпрReceipt: string | null;
    БалансоваяСтоимостьУпрExpense: string | null;
    СуммаАмортизацииTurnover: string | null;
    СуммаАмортизацииReceipt: string | null;
    СуммаАмортизацииExpense: string | null;
    СуммаАмортизацииУпрTurnover: string | null;
    СуммаАмортизацииУпрReceipt: string | null;
    СуммаАмортизацииУпрExpense: string | null;
    СуммаОбслуживанияTurnover: string | null;
    СуммаОбслуживанияReceipt: string | null;
    СуммаОбслуживанияExpense: string | null;
    СуммаОбслуживанияУпрTurnover: string | null;
    СуммаОбслуживанияУпрReceipt: string | null;
    СуммаОбслуживанияУпрExpense: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_ПрочиеАктивыВЭксплуатации_BalanceAndTurnover {
    ПодразделениеКомпании_Key: string | null;
    МОЛ_Key: string | null;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    Автомобиль_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    БалансоваяСтоимостьOpeningBalance: string | null;
    БалансоваяСтоимостьTurnover: string | null;
    БалансоваяСтоимостьReceipt: string | null;
    БалансоваяСтоимостьExpense: string | null;
    БалансоваяСтоимостьClosingBalance: string | null;
    БалансоваяСтоимостьУпрOpeningBalance: string | null;
    БалансоваяСтоимостьУпрTurnover: string | null;
    БалансоваяСтоимостьУпрReceipt: string | null;
    БалансоваяСтоимостьУпрExpense: string | null;
    БалансоваяСтоимостьУпрClosingBalance: string | null;
    СуммаАмортизацииOpeningBalance: string | null;
    СуммаАмортизацииTurnover: string | null;
    СуммаАмортизацииReceipt: string | null;
    СуммаАмортизацииExpense: string | null;
    СуммаАмортизацииClosingBalance: string | null;
    СуммаАмортизацииУпрOpeningBalance: string | null;
    СуммаАмортизацииУпрTurnover: string | null;
    СуммаАмортизацииУпрReceipt: string | null;
    СуммаАмортизацииУпрExpense: string | null;
    СуммаАмортизацииУпрClosingBalance: string | null;
    СуммаОбслуживанияOpeningBalance: string | null;
    СуммаОбслуживанияTurnover: string | null;
    СуммаОбслуживанияReceipt: string | null;
    СуммаОбслуживанияExpense: string | null;
    СуммаОбслуживанияClosingBalance: string | null;
    СуммаОбслуживанияУпрOpeningBalance: string | null;
    СуммаОбслуживанияУпрTurnover: string | null;
    СуммаОбслуживанияУпрReceipt: string | null;
    СуммаОбслуживанияУпрExpense: string | null;
    СуммаОбслуживанияУпрClosingBalance: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_РеализованныеТовары_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    СуммаУпр: string | null;
    СуммаПродажи: string | null;
    СуммаРегл: string | null;
    СуммаПродажиРегл: string | null;
    ХозОперация_Key: string | null;
    Вознаграждение: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
}
export interface AccumulationRegister_РеализованныеТовары_Balance {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаПродажиBalance: string | null;
    СуммаРеглBalance: string | null;
    СуммаПродажиРеглBalance: string | null;
    ДокументПередачи_Type: string | null;
}
export interface AccumulationRegister_РеализованныеТовары_Turnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаПродажиTurnover: string | null;
    СуммаПродажиReceipt: string | null;
    СуммаПродажиExpense: string | null;
    СуммаРеглTurnover: string | null;
    СуммаРеглReceipt: string | null;
    СуммаРеглExpense: string | null;
    СуммаПродажиРеглTurnover: string | null;
    СуммаПродажиРеглReceipt: string | null;
    СуммаПродажиРеглExpense: string | null;
    ДокументПередачи_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_РеализованныеТовары_BalanceAndTurnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    Номенклатура_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаПродажиOpeningBalance: string | null;
    СуммаПродажиTurnover: string | null;
    СуммаПродажиReceipt: string | null;
    СуммаПродажиExpense: string | null;
    СуммаПродажиClosingBalance: string | null;
    СуммаРеглOpeningBalance: string | null;
    СуммаРеглTurnover: string | null;
    СуммаРеглReceipt: string | null;
    СуммаРеглExpense: string | null;
    СуммаРеглClosingBalance: string | null;
    СуммаПродажиРеглOpeningBalance: string | null;
    СуммаПродажиРеглTurnover: string | null;
    СуммаПродажиРеглReceipt: string | null;
    СуммаПродажиРеглExpense: string | null;
    СуммаПродажиРеглClosingBalance: string | null;
    ДокументПередачи_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_РеализованныеАвтомобили_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Количество: string | null;
    СуммаУпр: string | null;
    СуммаПродажи: string | null;
    СуммаРегл: string | null;
    СуммаПродажиРегл: string | null;
    ХозОперация_Key: string | null;
    Вознаграждение: string | null;
    Recorder_Type: string;
    ДокументПередачи_Type: string | null;
}
export interface AccumulationRegister_РеализованныеАвтомобили_Balance {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    КоличествоBalance: string | null;
    СуммаУпрBalance: string | null;
    СуммаПродажиBalance: string | null;
    СуммаРеглBalance: string | null;
    СуммаПродажиРеглBalance: string | null;
    ДокументПередачи_Type: string | null;
}
export interface AccumulationRegister_РеализованныеАвтомобили_Turnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаПродажиTurnover: string | null;
    СуммаПродажиReceipt: string | null;
    СуммаПродажиExpense: string | null;
    СуммаРеглTurnover: string | null;
    СуммаРеглReceipt: string | null;
    СуммаРеглExpense: string | null;
    СуммаПродажиРеглTurnover: string | null;
    СуммаПродажиРеглReceipt: string | null;
    СуммаПродажиРеглExpense: string | null;
    ДокументПередачи_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_РеализованныеАвтомобили_BalanceAndTurnover {
    Контрагент_Key: string | null;
    Автомобиль_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    СуммаПродажиOpeningBalance: string | null;
    СуммаПродажиTurnover: string | null;
    СуммаПродажиReceipt: string | null;
    СуммаПродажиExpense: string | null;
    СуммаПродажиClosingBalance: string | null;
    СуммаРеглOpeningBalance: string | null;
    СуммаРеглTurnover: string | null;
    СуммаРеглReceipt: string | null;
    СуммаРеглExpense: string | null;
    СуммаРеглClosingBalance: string | null;
    СуммаПродажиРеглOpeningBalance: string | null;
    СуммаПродажиРеглTurnover: string | null;
    СуммаПродажиРеглReceipt: string | null;
    СуммаПродажиРеглExpense: string | null;
    СуммаПродажиРеглClosingBalance: string | null;
    ДокументПередачи_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_тмбВнутренниеПартии_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Количество: string | null;
    Сумма: string | null;
    Recorder_Type: string;
    Партия_Type: string | null;
}
export interface AccumulationRegister_тмбВнутренниеПартии_Balance {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister_тмбВнутренниеПартии_Turnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_тмбВнутренниеПартии_BalanceAndTurnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтатусПартии: string | null;
    Партия: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    Партия_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя: string | null;
    ДатаСнятияРезерва: string | null;
    Количество: string | null;
    Recorder_Type: string;
    ЗаказПокупателя_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей_Balance {
    Номенклатура_Key: string | null;
    ЗаказПокупателя: string | null;
    ДатаСнятияРезерва: string | null;
    КоличествоBalance: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей_Turnover {
    Номенклатура_Key: string | null;
    ЗаказПокупателя: string | null;
    ДатаСнятияРезерва: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    ЗаказПокупателя_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_РезервыЗаказовПокупателей_BalanceAndTurnover {
    Номенклатура_Key: string | null;
    ЗаказПокупателя: string | null;
    ДатаСнятияРезерва: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    ЗаказПокупателя_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаказыПоставщикам_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    ЗаявкаНаЗаказПоставщику: string | null;
    ЗаказПокупателя_Key: string | null;
    КонтрагентПрайс: string | null;
    Количество: string | null;
    Резерв: string | null;
    Recorder_Type: string;
    ЗаявкаНаЗаказПоставщику_Type: string | null;
    КонтрагентПрайс_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаказыПоставщикам_Balance {
    Номенклатура_Key: string | null;
    ЗаявкаНаЗаказПоставщику: string | null;
    ЗаказПокупателя_Key: string | null;
    КонтрагентПрайс: string | null;
    КоличествоBalance: string | null;
    РезервBalance: string | null;
    ЗаявкаНаЗаказПоставщику_Type: string | null;
    КонтрагентПрайс_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаказыПоставщикам_Turnover {
    Номенклатура_Key: string | null;
    ЗаявкаНаЗаказПоставщику: string | null;
    ЗаказПокупателя_Key: string | null;
    КонтрагентПрайс: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    ЗаявкаНаЗаказПоставщику_Type: string | null;
    КонтрагентПрайс_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаказыПоставщикам_BalanceAndTurnover {
    Номенклатура_Key: string | null;
    ЗаявкаНаЗаказПоставщику: string | null;
    ЗаказПокупателя_Key: string | null;
    КонтрагентПрайс: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    РезервOpeningBalance: string | null;
    РезервTurnover: string | null;
    РезервReceipt: string | null;
    РезервExpense: string | null;
    РезервClosingBalance: string | null;
    ЗаявкаНаЗаказПоставщику_Type: string | null;
    КонтрагентПрайс_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_СобранныеЗаказы_RowType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    РасходныйСкладскойОрдер_Key: string | null;
    Склад_Key: string | null;
    Кладовщик_Key: string | null;
    ДатаНачала: string | null;
    ДатаОкончания: string | null;
}
export interface AccumulationRegister_СкладскиеЗаказы_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_СкладПолучатель_Key: string | null;
    Заказано: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister_СкладскиеЗаказы_Balance {
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_СкладПолучатель_Key: string | null;
    ЗаказаноBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
}
export interface AccumulationRegister_СкладскиеЗаказы_Turnover {
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_СкладПолучатель_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ЗаказаноTurnover: string | null;
    ЗаказаноReceipt: string | null;
    ЗаказаноExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister_СкладскиеЗаказы_BalanceAndTurnover {
    Контрагент_Key: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_СкладПолучатель_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    ЗаказаноOpeningBalance: string | null;
    ЗаказаноTurnover: string | null;
    ЗаказаноReceipt: string | null;
    ЗаказаноExpense: string | null;
    ЗаказаноClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    Склад_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    Количество: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути_Balance {
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    Склад_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    КоличествоBalance: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути_Turnover {
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    Склад_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ЗаявкиНаТоварВПути_BalanceAndTurnover {
    Номенклатура_Key: string | null;
    Партия_Key: string | null;
    Склад_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ТоварыЗаказанные_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    Контрагент_Key: string | null;
    СкладПрибытия_Key: string | null;
    СкладПолучатель_Key: string | null;
    Заявка_Key: string | null;
    КоличествоЗаказа: string | null;
    КоличествоЗаявки: string | null;
    ХозОперация_Key: string | null;
    Recorder_Type: string;
}
export interface AccumulationRegister__ЛВГ_ТоварыЗаказанные_Balance {
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    Контрагент_Key: string | null;
    СкладПрибытия_Key: string | null;
    СкладПолучатель_Key: string | null;
    Заявка_Key: string | null;
    КоличествоЗаказаBalance: string | null;
    КоличествоЗаявкиBalance: string | null;
}
export interface AccumulationRegister__ЛВГ_ТоварыЗаказанные_Turnover {
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    Контрагент_Key: string | null;
    СкладПрибытия_Key: string | null;
    СкладПолучатель_Key: string | null;
    Заявка_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоЗаказаTurnover: string | null;
    КоличествоЗаказаReceipt: string | null;
    КоличествоЗаказаExpense: string | null;
    КоличествоЗаявкиTurnover: string | null;
    КоличествоЗаявкиReceipt: string | null;
    КоличествоЗаявкиExpense: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЛВГ_ТоварыЗаказанные_BalanceAndTurnover {
    ЗаказПоставщику_Key: string | null;
    Номенклатура_Key: string | null;
    Контрагент_Key: string | null;
    СкладПрибытия_Key: string | null;
    СкладПолучатель_Key: string | null;
    Заявка_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоЗаказаOpeningBalance: string | null;
    КоличествоЗаказаTurnover: string | null;
    КоличествоЗаказаReceipt: string | null;
    КоличествоЗаказаExpense: string | null;
    КоличествоЗаказаClosingBalance: string | null;
    КоличествоЗаявкиOpeningBalance: string | null;
    КоличествоЗаявкиTurnover: string | null;
    КоличествоЗаявкиReceipt: string | null;
    КоличествоЗаявкиExpense: string | null;
    КоличествоЗаявкиClosingBalance: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЕТС_распределениеДоставки_RowType {
    Recorder_Key: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    Количество: string | null;
    База: string | null;
    Сумма: string | null;
    ДокументБазы: string | null;
    Партия_Type: string | null;
    ДокументБазы_Type: string | null;
}
export interface AccumulationRegister__ЕТС_распределениеДоставки_Turnover {
    СкладКомпании_Key: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder_Key: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    БазаTurnover: string | null;
    СуммаTurnover: string | null;
    Партия_Type: string | null;
}
export interface AccumulationRegister__ЕТС_оплатыПокупателей_RowType {
    Recorder: string;
    Period: string | null;
    LineNumber: string;
    Active: boolean | null;
    RecordType: string | null;
    Организация_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    ДокументДолга: string | null;
    СкладКомпании_Key: string | null;
    Количество: string | null;
    Сумма: string | null;
    СуммаУпр: string | null;
    ДокументПогашенияДолга: string | null;
    Recorder_Type: string;
    ДокументДолга_Type: string | null;
    ДокументПогашенияДолга_Type: string | null;
}
export interface AccumulationRegister__ЕТС_оплатыПокупателей_Balance {
    Организация_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    ДокументДолга: string | null;
    СкладКомпании_Key: string | null;
    КоличествоBalance: string | null;
    СуммаBalance: string | null;
    СуммаУпрBalance: string | null;
    ДокументДолга_Type: string | null;
}
export interface AccumulationRegister__ЕТС_оплатыПокупателей_Turnover {
    Организация_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    ДокументДолга: string | null;
    СкладКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    ДокументДолга_Type: string | null;
    Recorder_Type: string | null;
}
export interface AccumulationRegister__ЕТС_оплатыПокупателей_BalanceAndTurnover {
    Организация_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Номенклатура_Key: string | null;
    ЗаказПокупателя_Key: string | null;
    ДокументДолга: string | null;
    СкладКомпании_Key: string | null;
    Period: string | null;
    SecondPeriod: string | null;
    MinutePeriod: string | null;
    HourPeriod: string | null;
    DayPeriod: string | null;
    WeekPeriod: string | null;
    TenDaysPeriod: string | null;
    MonthPeriod: string | null;
    QuarterPeriod: string | null;
    HalfYearPeriod: string | null;
    YearPeriod: string | null;
    Recorder: string | null;
    LineNumber: string | null;
    КоличествоOpeningBalance: string | null;
    КоличествоTurnover: string | null;
    КоличествоReceipt: string | null;
    КоличествоExpense: string | null;
    КоличествоClosingBalance: string | null;
    СуммаOpeningBalance: string | null;
    СуммаTurnover: string | null;
    СуммаReceipt: string | null;
    СуммаExpense: string | null;
    СуммаClosingBalance: string | null;
    СуммаУпрOpeningBalance: string | null;
    СуммаУпрTurnover: string | null;
    СуммаУпрReceipt: string | null;
    СуммаУпрExpense: string | null;
    СуммаУпрClosingBalance: string | null;
    ДокументДолга_Type: string | null;
    Recorder_Type: string | null;
}
export interface InformationRegister_УРВ_ТабельноеВремя_RowType {
    Recorder_Key: string | null;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    Сотрудник: string;
    Цех_Key: string;
    ВидИнтервала_Key: string;
    Часы: string | null;
    Сотрудник_Type: string;
}
export interface InformationRegister_НеобходимостьВыгрузкиЗаказаНаСайт_AlfaAvto1C_ru_RowType {
    Recorder_Key: string | null;
    LineNumber: string | null;
    Active: boolean | null;
    ЗаказПокупателяССайта_Key: string;
}
export interface InformationRegister_ОграничениеАссортиментаПодразделения_RowType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПодразделениеКомпании_Key: string;
    Номенклатура_Key: string;
    Состояние: string | null;
    Цена: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СтавкаНДС_Key: string | null;
    БазовыйАссортимент: boolean | null;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовНаценки_RowType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПрайсЛист_Key: string;
    ТипЦен_Key: string;
    ПодразделениеКомпании_Key: string;
    ТегПозиции: string;
    Производитель_Key: string;
    Наценка: string | null;
    ОкруглятьДо: string | null;
    Отменена: boolean | null;
    АлгоритмРасчетаЦены: string | null;
}
export interface InformationRegister_ПрайсЛистыКонтрагентовСкидки_RowType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ПрайсЛист_Key: string;
    ТегПозиции: string;
    Производитель_Key: string;
    Скидка: string | null;
    Отменена: boolean | null;
}
export interface InformationRegister_СвязьЗаказаССайтаСОсновнымЗаказомПокупателя_AlfaAvto1C_ru_RowType {
    Recorder_Key: string | null;
    LineNumber: string | null;
    Active: boolean | null;
    ЗаказПокупателя_Key: string;
}
export interface InformationRegister_СостоянияДокументов_RowType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    Пользователь_Key: string;
    СтатусДокумента: string;
    Сумма: string | null;
    Комментарий: string | null;
    Recorder_Type: string;
}
export interface InformationRegister_ТехническоеДиагностирование_RowType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ДоговорПроведенияТехническогоОсмотра_Key: string;
    Автомобиль_Key: string;
    Номенклатура_Key: string;
    ХозОперация_Key: string;
    ТребованиеКТранспортномуСредству_Key: string;
    Выполнено: boolean | null;
    Значение: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
}
export interface InformationRegister_Цены_RowType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Номенклатура_Key: string;
    ХарактеристикаНоменклатуры_Key: string;
    ЕдиницаИзмерения_Key: string;
    ПодразделениеКомпании_Key: string;
    Контрагент_Key: string;
    Цена: string | null;
    _ЦенаМинимальная: string | null;
    Recorder_Type: string;
}
export interface InformationRegister_ЦеныАвтомобилей_RowType {
    Recorder: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Автомобиль: string;
    ВариантКомплектации_Key: string;
    Цена: string | null;
    Recorder_Type: string;
    Автомобиль_Type: string;
}
export interface InformationRegister_ЦеныАвторабот_RowType {
    Recorder_Key: string;
    Period: string;
    LineNumber: string | null;
    Active: boolean | null;
    ТипЦен_Key: string;
    Авторабота_Key: string;
    Модель_Key: string;
    ДоговорВзаиморасчетов_Key: string;
    Цех_Key: string;
    ВидРемонта_Key: string;
    Нормочас_Key: string | null;
    Валюта_Key: string | null;
    Цена: string | null;
}
export interface Catalog_Автоработы_НормыВремени_RowType {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    ВремяВыполнения: string | null;
}
export interface Document__ЛВГ_КорректировкаЗаявки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_ЗаявкаНаХранениеШин_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_ЗаявкаНаХранениеШин_Шины_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Диск: string | null;
    Количество: number | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    РасположениеШины: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Примечание: string | null;
    Ячейка_Key: string | null;
    ИдентификаторКартинки: string | null;
}
export interface Catalog_БонусныеПрограммы_ПравилаНачисленияБонусов_RowType {
    Ref_Key: string;
    LineNumber: string;
    Группа: string | null;
    Процент: string | null;
    Группа_Type: string | null;
}
export interface Catalog_БонусныеПрограммы_ПравилаСписанияБонусов_RowType {
    Ref_Key: string;
    LineNumber: string;
    Группа: string | null;
    Процент: string | null;
    Группа_Type: string | null;
}
export interface Catalog_ПодтверждающиеДокументы_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура_Type: string | null;
}
export interface Catalog_ВидыПлановКомпании_ПараметрыПлана_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидПараметра_Key: string | null;
    ТипЗначения: string | null;
}
export interface Catalog_ВидыПлановКомпании_БазовыеПланы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидПлана_Key: string | null;
    ВидЗависимости: string | null;
    ОбъектПланированияПоАналитике: number | null;
    ВыборОбъектаПланированияПоАналитике: string | null;
}
export interface Catalog_ВидыПлановКомпании_Подразделения_RowType {
    Ref_Key: string;
    LineNumber: string;
    Подразделение_Key: string | null;
    ОтсрочкаПлана: string | null;
    ОтсрочкаФакта: string | null;
}
export interface Catalog_ВидыПлановКомпании_ОтчетыИОбработки_RowType {
    Ref_Key: string;
    LineNumber: string;
    Наименование: string | null;
    ВидОбъекта: number | null;
    ПутьКОбъекту: string | null;
    ФлагЗаполненияПлана: boolean | null;
    ФлагПроверкиПлана: boolean | null;
    ФлагЗаполненияФакта: boolean | null;
    ВыборВидаОбъекта: string | null;
}
export interface Catalog_ВидыПлатежей_ТаблицаСоответствий_RowType {
    Ref_Key: string;
    LineNumber: string;
    КодыОператора: string | null;
    Платеж_Key: string | null;
}
export interface Document_РазукомплектацияАвтомобилей_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
}
export interface Document_РазукомплектацияАвтомобилей_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    КоличествоОпций: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
}
export interface Catalog_ВидыРемонта_Гарантия_RowType {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
}
export interface Catalog_ВидыРемонта_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    Количество: string | null;
}
export interface Catalog_ВидыРемонта_НастройкаУведомлений_RowType {
    Ref_Key: string;
    LineNumber: string;
    СостояниеЗаказНаряда_Key: string | null;
    ШаблонСообщения_Key: string | null;
}
export interface Document_КорректировкаПоступления_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПоДокументуРеализации: boolean | null;
    Подтверждение: boolean | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоДоКорректировки: string | null;
    КоличествоРазница: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияПоДокументуРеализации_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоДокументуРеализации: string | null;
    Цена: string | null;
    ЦенаРозничная: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаНДСДоКорректировки: string | null;
    СуммаНДСРазница: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаРозничная: string | null;
    СуммаРозничнаяПоДокументуРеализации: string | null;
    СуммаРозничнаяДоКорректировки: string | null;
    СуммаРозничнаяРазница: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаВсегоРазница: string | null;
    Источник: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_КорректировкаПоступления_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
    Возврат: boolean | null;
}
export interface Catalog_ВнешниеПечатныеФормы_Принадлежность_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПредставлениеОбъекта: string | null;
    ИмяТабличнойЧастиПредставление: string | null;
    ИмяОбъекта: string | null;
    ИмяТабличнойЧасти: string | null;
    НастройкиПостроителяОтбор_Base64Data: string | null;
    ПредставлениеОтбораПостроителя: string | null;
    НастройкиПостроителяОтбор_Type: string | null;
    НастройкиПостроителяОтбор: string | null;
}
export interface Catalog_ГрафикиРаботы_Смещение_RowType {
    Ref_Key: string;
    LineNumber: string;
    НомерДня: number | null;
    Смена_Key: string | null;
    НачалоРабочегоВремени: string | null;
    КонецРабочегоВремени: string | null;
    Продолжительность: string | null;
    ВидДня: string | null;
    Банковский: boolean | null;
    Исключение: boolean | null;
    Комментарий: string | null;
}
export interface Document_КорректировкаЗаказаПоставщику_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
}
export interface Catalog_ГруппыТоваровОборудования_ОграниченияЗаполненияГруппы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТипГруппаНоменклатуры: string | null;
    ТипГруппаНоменклатуры_Type: string | null;
}
export interface Document_ВозвратОтПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ДокументПродажи: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    Себестоимость: string | null;
    ГТД_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    ДокументПродажи_Type: string | null;
    Партия_Type: string | null;
}
export interface Document_ВозвратОтПокупателя_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_ДействияНаЗначимыеСобытия_Соответствия_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПредставлениеРеквизита: string | null;
    РеквизитОбъекта: string | null;
    ВидПравила: string | null;
    Правило: string | null;
    ПутьКДанным: string | null;
    ПроизвольныйКод: string | null;
    Правило_Type: string | null;
}
export interface Catalog_ДействияНаЗначимыеСобытия_ПолучателиНапоминания_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидПравила: string | null;
    Значение: string | null;
    ПутьКДанным: string | null;
    ПроизвольныйКод: string | null;
    Значение_Type: string | null;
}
export interface Catalog_ДействияНаЗначимыеСобытия_ПолучателиПисьма_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидПравила: string | null;
    АдресЭлектроннойПочты: string | null;
    ПроизвольныйКод: string | null;
    Представление: string | null;
    КодГруппыАдреса: string | null;
    СсылкаНаОбъект_Key: string | null;
}
export interface Document_ТехническоеДиагностирование_Требования_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТребованиеКТранспортномуСредству_Key: string | null;
    Выполнено: boolean | null;
    Значение: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
    ВыполненоНаПервичном: boolean | null;
}
export interface Catalog_Должности_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
}
export interface Document_ИзменениеЦенОпций_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Опция_Key: string | null;
    ЦенаБазовая: string | null;
    ПроцентНаценки: string | null;
    Цена: string | null;
    СуммаНаценки: string | null;
}
export interface Document_ПереразмещениеТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЗаявкаНаХранениеШин_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмеренияНовая_Key: string | null;
    ЯчейкаНовая_Key: string | null;
    КоличествоБазовоеНовое: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Ячейка_Key: string | null;
    КоличествоБазовое: string | null;
    Коэффициент: string | null;
}
export interface Catalog_ЗначимыеСобытия_Условия_RowType {
    Ref_Key: string;
    LineNumber: string;
    Использование: boolean | null;
    ВидУсловия: boolean | null;
    Представление: string | null;
    ПутьКДанным: string | null;
    ТекстПроизвольногоУсловия: string | null;
    ВидСравнения: string | null;
    ЗначениеСравнения: string | null;
    ЗначениеСравнения_Type: string | null;
}
export interface Document_РасходныйКассовыйОрдер_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    ХарактеристикаНоменклатуры_Type: string | null;
}
export interface Document_РасходныйКассовыйОрдер_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ОтгрузкаТоваровКодовМаркировки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    СуммаНДС: string | null;
    СтавкаНДС_Key: string | null;
    Сумма: string | null;
}
export interface Document_ОтгрузкаТоваровКодовМаркировки_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_Чек_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    МестоРазмещения_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Набор_Key: string | null;
    СуммаСкидкиБонусами: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_Чек_Оплаты_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
}
export interface Document_Чек_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_КлассификаторСтранМира_ПрефиксыШК_RowType {
    Ref_Key: string;
    LineNumber: string;
    Префикс: string | null;
}
export interface Document_ЗаменаВЗаказеПоставщику_Замены_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
}
export interface Document_ЗаменаВЗаказеПоставщику_ТоварыЗаменители_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
}
export interface Document_ЗаменаВЗаказеПоставщику_РаспределениеЗаказа_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ЗаказПоставщику_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПриходныйКассовыйОрдер_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    ХарактеристикаНоменклатуры_Type: string | null;
}
export interface Document_ПриходныйКассовыйОрдер_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_Модели_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Цена: string | null;
}
export interface Catalog_Номенклатура_СоставНабора_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_ТипСвязи: string | null;
}
export interface Catalog_Номенклатура_ЯчейкиХраненияУдалить_RowType {
    Ref_Key: string;
    LineNumber: string;
    СкладКомпании_Key: string | null;
    ЯчейкаХранения_Key: string | null;
}
export interface Catalog_НастройкиФункциональнойПанели_ДоступныеКнопки_RowType {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Шрифт_Base64Data: string | null;
    Цвет_Base64Data: string | null;
    Картинка_Base64Data: string | null;
    Выбран: boolean | null;
    Представление: string | null;
    Шрифт_Type: string | null;
    Цвет_Type: string | null;
    Картинка_Type: string | null;
    Шрифт: string | null;
    Цвет: string | null;
    Картинка: string | null;
}
export interface Catalog_НастройкиФункциональнойПанели_ДоступнаяИнформация_RowType {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Выбран: boolean | null;
    Представление: string | null;
}
export interface Catalog_ОписаниеПоследовательностейСобытий_ОчередныеСобытия_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидСобытия: string | null;
    ПриНаличии: string | null;
    ПриОтсутствии: string | null;
    ПланируетсяПриНаличии: boolean | null;
}
export interface Catalog_Опции_СоставНабора_RowType {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
}
export interface Catalog_Пользователи_НастройкиАРМОтчеты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Настройка_Key: string | null;
    Основная: boolean | null;
}
export interface Catalog_ПравилаМиграцииИДоступа_ПодразделенияИнформационныхБаз_RowType {
    Ref_Key: string;
    LineNumber: string;
    Подразделение_Key: string | null;
    ИнформационнаяБаза_Key: string | null;
    ЗапретитьПросмотр: boolean | null;
    ЗапретитьИзменение: boolean | null;
}
export interface Document_СнятиеРезервовАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
}
export interface Catalog_ПрайсЛистыКонтрагентов_СтруктураФайлаПрайсЛиста_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИмяРеквизитаПрайсЛиста: string | null;
    ИмяПоляФайла: string | null;
    Ключевое: boolean | null;
}
export interface Catalog_ПрайсЛистыКонтрагентов_ЗаголовкиКолонокВПрайсЛисте_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИмяКолонки: string | null;
    ПредставлениеКолонки: string | null;
}
export interface Catalog_ПрайсЛистыКонтрагентов_СтруктураСтраницПрайсЛиста_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИмяЛиста: string | null;
    Использовать: boolean | null;
    СтрокаЗаголовковКолонок: string | null;
    СтрокаНачало: string | null;
    СтрокаКонец: string | null;
    ОбразецДанных_Base64Data: string | null;
    ОбразецДанных_Type: string | null;
    ОбразецДанных: string | null;
}
export interface Document_СчетНаОплату_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СуммаСкидки: string | null;
    ПроцентСкидки: string | null;
    Комментарий: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Поставщик: string | null;
    СрокПоставкиВСтроке: string | null;
    КлючСтрокиПоставщика: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения_Type: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Catalog_Производители_Синонимы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Синоним: string | null;
    Ошибка: boolean | null;
}
export interface Catalog_Производители_ДонорыАртикулов_RowType {
    Ref_Key: string;
    LineNumber: string;
    Производитель_Key: string | null;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    СпособРаспределения: number | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    КоличествоТюмени: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние_РаспределениеТовара_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    _ЛВГ_Склад_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document__ЛВГ_КорректировкаЗаявкиНаПоступние_ТюменскийТовар_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Catalog_РассылкиОтчетов_Отчеты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Отчет_Key: string | null;
    ОтправлятьЕслиПустой: boolean | null;
    Настройки_Base64Data: string | null;
    Представление: string | null;
    ИмяОтчета: string | null;
    ВариантЗагрузкиПериода: string | null;
    ПолеОтбора: string | null;
    Настройки_Type: string | null;
    Настройки: string | null;
}
export interface Catalog_РассылкиОтчетов_ФорматыОтчетов_RowType {
    Ref_Key: string;
    LineNumber: string;
    Отчет_Key: string | null;
    Формат: string | null;
}
export interface Catalog_РассылкиОтчетов_Получатели_RowType {
    Ref_Key: string;
    LineNumber: string;
    Получатель: string | null;
    Исключен: boolean | null;
    Получатель_Type: string | null;
}
export interface Catalog_СервисныеКампании_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Авторабота: string | null;
    Количество: string | null;
    Авторабота_Type: string | null;
}
export interface Catalog_СервисныеКампании_ДиапазоныVIN_RowType {
    Ref_Key: string;
    LineNumber: string;
    НачальноеЗначение: string | null;
    КонечноеЗначение: string | null;
}
export interface Catalog_Смены_Интервалы_RowType {
    Ref_Key: string;
    LineNumber: string;
    НачалоРабочегоВремени: string | null;
    КонецРабочегоВремени: string | null;
    ВидИнтервала_Key: string | null;
    Продолжительность: string | null;
}
export interface Document_ИзменениеЦенАвторабот_Автоработы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    Модель_Key: string | null;
    Нормочас_Key: string | null;
    Цена: string | null;
}
export interface Document_Событие_Пользователи_RowType {
    Ref_Key: string;
    LineNumber: string;
    Пользователь_Key: string | null;
    Ответственный: boolean | null;
}
export interface Document_Событие_СторонниеЛица_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент: string | null;
    КонтактноеЛицо_Key: string | null;
    КонтактнаяИнформация: string | null;
    ТипКонтактнойИнформации: string | null;
    ВладелецКИ: string | null;
    Статус: string | null;
    ДатаПолучения: string | null;
    ДатаСобытия: string | null;
    GUID: string | null;
    ОписаниеОшибки: string | null;
    Контрагент_Type: string | null;
    ВладелецКИ_Type: string | null;
}
export interface Document_Событие_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
}
export interface Document_Событие_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль: string | null;
    Количество: string | null;
    Автомобиль_Type: string | null;
}
export interface Catalog_СтатусыРабочегоЛиста_ШаблоныСобытий_RowType {
    Ref_Key: string;
    LineNumber: string;
    ШаблонСобытия: string | null;
    Сдвиг: number | null;
}
export interface Document_ОтчетКомиссионера_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Вознаграждение: string | null;
    ДокументПередачи: string | null;
    ГТД_Key: string | null;
    ДокументПередачи_Type: string | null;
}
export interface Catalog_СтатьиДоходовИРасходов_СтатьиРаспределения_RowType {
    Ref_Key: string;
    LineNumber: string;
    СтатьяРаспределения_Key: string | null;
}
export interface Catalog_СтруктураИнформационныхБаз_Подразделения_RowType {
    Ref_Key: string;
    LineNumber: string;
    Подразделение_Key: string | null;
    ВключаяДочерние: boolean | null;
}
export interface Catalog_сфпТелефонныеКниги_ВидыТелефонов_RowType {
    Ref_Key: string;
    LineNumber: string;
    Вид: string | null;
    Идентификатор: string | null;
    Наименование: string | null;
    Псевдоним: string | null;
    Тип: number | null;
    Пометка: boolean | null;
    Вид_Type: string | null;
}
export interface Document_КорректировкаРеализацииАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПоДокументуРеализации: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    VIN: string | null;
    СуммаРазница: string | null;
    СуммаНДСРазница: string | null;
    СуммаВсегоРазница: string | null;
    ИзДокументаОснования: boolean | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаНДСДоКорректировки: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоРазница: string | null;
}
export interface Document_ЗаявкаНаРасходДС_Платежи_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДатаПлатежа: string | null;
    СтатьяРасходов_Key: string | null;
    Описание: string | null;
    Сумма: string | null;
}
export interface Catalog_ТиповыеАнкеты_ВопросыАнкеты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Вопрос_Key: string | null;
    Раздел_Key: string | null;
    Обязательный: string | null;
    ВопросУсловия_Key: string | null;
    ОтветУсловия: string | null;
    УсловиеОтвета: string | null;
    ВесВопроса: string | null;
    СекундОтвета: string | null;
    ОтветУсловия_Type: string | null;
}
export interface Catalog_ТиповыеАнкеты_СписокЗначенийУсловия_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВопросВладелец_Key: string | null;
    ЗначениеСписка: string | null;
    ЗначениеСписка_Type: string | null;
}
export interface Document_БюджетДоходовИРасходов_РасходыИДоходы_RowType {
    Ref_Key: string;
    LineNumber: string;
    СтатьяРасходовИДоходов_Key: string | null;
    СуммаДоход: string | null;
    СуммаРасход: string | null;
    СпособЗаполнения: string | null;
}
export interface Document__ЛВГ_РегистрацияДатыСнятияРезерва_Состав_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЗаказПокупателя_Key: string | null;
    СтараяДата: string | null;
    НоваяДата: string | null;
}
export interface Catalog_ТипыЦен_ПроцентыСкидкиНаценки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТипНоменклатуры_Key: string | null;
    ПроцентСкидкиНаценки: string | null;
}
export interface Catalog_ТребованияКТранспортнымСредствам_ДиапазонЗначений_RowType {
    Ref_Key: string;
    LineNumber: string;
    КатегорияТранспортногоСредства_Key: string | null;
    ЗначениеМин: string | null;
    ЗначениеМакс: string | null;
}
export interface Catalog_УчетныеЗаписиЭлектроннойПочты_Пользователи_RowType {
    Ref_Key: string;
    LineNumber: string;
    Пользователь_Key: string | null;
    Администрирование: boolean | null;
    Редактирование: boolean | null;
    Транспорт: boolean | null;
    УчетнаяЗаписьПоУмолчанию: boolean | null;
}
export interface Document_РеализацияТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтатьяДоходов_Key: string | null;
    Ячейка_Key: string | null;
    СуммаСкидкиБонусами: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
}
export interface Document_РеализацияТоваров_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Catalog_ШаблоныТекстовыхСообщений_СоответствиеРеквизитовИЗамен_RowType {
    Ref_Key: string;
    LineNumber: string;
    Представление: string | null;
    Имя: string | null;
    Мнемоника: string | null;
    Имя_Type: string | null;
}
export interface Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru_ИсключитьИзВыгрузкиСклады_RowType {
    Ref_Key: string;
    LineNumber: string;
    СкладКомпании_Key: string | null;
}
export interface Catalog_НастройкаОбменаССайтом_AlfaAvto1C_ru_ИсключитьИзВыгрузкиНоменклатуру_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
}
export interface Catalog__ЛВГ_Компании_ЮрЛица_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    КураторЮрлица_Key: string | null;
    ИНН: string | null;
}
export interface Document_БюджетОказанияУслугПоАвтоработам_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Работа_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    СуммаВсегоУпр: string | null;
    СуммаНДС: string | null;
}
export interface Catalog__ЛВГ_Перевозчики_Состав_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
}
export interface Document__ЛВГ_ПроверкаРСО_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ШтрихКод: string | null;
    КоличествоПроверки: string | null;
    КоличествоРазница: string | null;
}
export interface Document_SMS_Получатели_RowType {
    Ref_Key: string;
    LineNumber: string;
    НомерТелефона: string | null;
    Статус: string | null;
    ДатаЗавершения: string | null;
    ОписаниеОшибки: string | null;
    GUID_SMS: string | null;
    Контрагент: string | null;
    ТекстСообщения: string | null;
    КонтактнаяИнформация: string | null;
    ВладелецКИ: string | null;
    ТипКонтактнойИнформации: string | null;
    Миллисекунда: number | null;
    Контрагент_Type: string | null;
    ВладелецКИ_Type: string | null;
}
export interface Document_АвансовыйОтчет_Расходы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДатаРасхода: string | null;
    ДокументРасхода: string | null;
    Содержание: string | null;
    Сумма: string | null;
    СтатьяРасхода_Key: string | null;
    Контрагент_Key: string | null;
    Договор_Key: string | null;
    Сделка: string | null;
    НаРасчеты: boolean | null;
    Сделка_Type: string | null;
}
export interface Document_АвансовыйОтчет_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
}
export interface Document_АвансовыйОтчет_ВыданныеАвансы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДокументОснование: string | null;
    Сумма: string | null;
    ДокументОснование_Type: string | null;
}
export interface Document_АктПриемаПередачиЦенныхБумаг_ЦенныеБумаги_RowType {
    Ref_Key: string;
    LineNumber: string;
    ЦеннаяБумага_Key: string | null;
    Сумма: string | null;
    Номинал: string | null;
    Количество: string | null;
}
export interface Document_АктРазногласий_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПоЗаказНаряду: boolean | null;
    Подтверждение: boolean | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоПоЗаказНаряду: string | null;
    КоличествоРазница: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияПоЗаказНаряду_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоЗаказНаряду: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоЗаказНаряду_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоЗаказНаряду: string | null;
    СуммаНДСРазница: string | null;
    ПроцентСкидки: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидки: string | null;
    СуммаСкидкиСтроки: string | null;
    СуммаСкидкиПоЗаказНаряду: string | null;
    СуммаСкидкиРазница: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоЗаказНаряду: string | null;
    СуммаВсегоРазница: string | null;
}
export interface Document_АктРазногласий_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПоЗаказНаряду: boolean | null;
    Подтверждение: boolean | null;
    Работа_Key: string | null;
    Количество: string | null;
    КоличествоПоЗаказНаряду: string | null;
    КоличествоРазница: string | null;
    Нормочас_Key: string | null;
    НормочасПоЗаказНаряду_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоЗаказНаряду: string | null;
    КоэффициентРазница: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоЗаказНаряду_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоЗаказНаряду: string | null;
    СуммаНДСРазница: string | null;
    ПроцентСкидки: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидки: string | null;
    СуммаСкидкиСтроки: string | null;
    СуммаСкидкиПоЗаказНаряду: string | null;
    СуммаСкидкиРазница: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоЗаказНаряду: string | null;
    СуммаВсегоРазница: string | null;
}
export interface Document_АктСверкиВзаиморасчетов_ПоДаннымОрганизации_RowType {
    Ref_Key: string;
    LineNumber: string;
    Дата: string | null;
    Документ: string | null;
    Представление: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    УвеличениеДолга: string | null;
    УменьшениеДолга: string | null;
    Документ_Type: string | null;
    Сделка_Type: string | null;
}
export interface Document_АктСверкиВзаиморасчетов_ПоДаннымКонтрагента_RowType {
    Ref_Key: string;
    LineNumber: string;
    Дата: string | null;
    Документ: string | null;
    Представление: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    УвеличениеДолга: string | null;
    УменьшениеДолга: string | null;
    Документ_Type: string | null;
    Сделка_Type: string | null;
}
export interface Document_Амортизация_Активы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    БалансоваяСтоимость: string | null;
    НакопленнаяАмортизация: string | null;
    ПроцентАмортизации: string | null;
    СуммаАмортизации: string | null;
    ОстаточнаяСтоимость: string | null;
    Выработка: string | null;
    СтатьяРасходовПоАмортизации_Key: string | null;
}
export interface Document_БюджетДДС_СтатьиДДС_RowType {
    Ref_Key: string;
    LineNumber: string;
    СтатьяДДС_Key: string | null;
    БазоваяСуммаУпр: string | null;
    БазовыйБюджет: string | null;
    БазовыйБюджет_Type: string | null;
}
export interface Document_БюджетДДС_ГрафикРаспределенияДС_RowType {
    Ref_Key: string;
    LineNumber: string;
    СтатьяДДС_Key: string | null;
    Период: number | null;
    Процент: string | null;
    СуммаПогашенияУпр: string | null;
}
export interface Document_НазначениеСкидокСтроки_Скидки_RowType {
    Ref_Key: string;
    LineNumber: string;
    Скидка_Key: string | null;
    ФлагВытеснения: boolean | null;
    ЗначениеСкидки: string | null;
    Номенклатура: string | null;
    ТипНоменклатуры_Key: string | null;
    Свойство: string | null;
    Количество: string | null;
    Правило: string | null;
    СуммаСтроки: string | null;
    ДисконтнаяКарта_Key: string | null;
    СуммаНакопления: string | null;
    НачВремя: string | null;
    КонВремя: string | null;
    ДниНедели: string | null;
    ВидПрайсЛистаПодарка_Key: string | null;
    МаксимальнаяСуммаПодарка: string | null;
    СкладКомпании_Key: string | null;
    ИдентификаторСкидки: string | null;
    СкидкаНаТовары: boolean | null;
    СкидкаНаРаботы: boolean | null;
    Номенклатура_Type: string | null;
    Свойство_Type: string | null;
}
export interface Document_БюджетЗакупок_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаНДС: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетЗакупок_Услуги_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаВсегоРег: string | null;
    СуммаНДС: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетЗакупокАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаНДС: string | null;
}
export interface Document_БюджетПродаж_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаВсегоРег: string | null;
    СебестоимостьУпр: string | null;
    СуммаНДС: string | null;
    НормативнаяЦена: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетПродаж_Услуги_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    СуммаВсегоРег: string | null;
    СуммаНДС: string | null;
    Номенклатура_Type: string | null;
}
export interface Document_БюджетПродажАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цена: string | null;
    Количество: string | null;
    СуммаВсегоУпр: string | null;
    НормативнаяЦена: string | null;
    СебестоимостьУпр: string | null;
    СуммаНДС: string | null;
}
export interface Document_ВводВОборотКодовМаркировки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    СтранаПроизводства_Key: string | null;
    РегистрационныйНомерДТ: string | null;
    ДатаРегистрацииДТ: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответсвия: string | null;
}
export interface Document_ВводВОборотКодовМаркировки_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ВводВЭксплуатацию_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Актив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    БалансоваяСтоимость: string | null;
    МОЛ_Key: string | null;
    СтатьяРасходовПоАмортизации_Key: string | null;
    Ячейка_Key: string | null;
}
export interface Document_ВводВЭксплуатациюАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Актив_Key: string | null;
    ТипЭксплуатации_Key: string | null;
    БалансоваяСтоимость: string | null;
    МОЛ_Key: string | null;
    МаксимальнаяПродолжительностьЭксплуатации: number | null;
    МаксимальныйПробег: string | null;
}
export interface Document_ВводОстатковАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ГТД_Key: string | null;
    АвтомобильБУ: boolean | null;
}
export interface Document_ВводОстатковАвтомобилей_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_ВводОстатковВзаиморасчетов_Состав_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    СуммаДебет: string | null;
    СуммаКредит: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Сделка_Type: string | null;
}
export interface Document_ВводОстатковНакопительныхСумм_Накопления_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    Карточка_Key: string | null;
    ПериодНакопления: string | null;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
}
export interface Document_ВводОстатковПрочихАктивов_Активы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    ДатаВводаВЭксплуатацию: string | null;
    ТипЭксплуатации_Key: string | null;
    ОстаточнаяСтоимость: string | null;
    СуммаАмортизации: string | null;
    СуммаОбслуживания: string | null;
    СрокЭксплуатации: string | null;
    Количество: string | null;
}
export interface Document_ВводОстатковТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
}
export interface Document_ВводОстатковТоваровВПроизводстве_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_ВводОстатковТоваровВПроизводстве_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_Взаимозачет_Состав_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДоговорВзаиморасчетовДебитор_Key: string | null;
    ДоговорВзаиморасчетовКредитор_Key: string | null;
    СделкаДебитор: string | null;
    СделкаКредитор: string | null;
    КурсВалютыДоговораДебитора: string | null;
    КурсВалютыДоговораКредитора: string | null;
    Сумма: string | null;
    СделкаДебитор_Type: string | null;
    СделкаКредитор_Type: string | null;
}
export interface Document_ВозвратВОборотКодовМаркировки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ТоварОплачен: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответсвия: string | null;
}
export interface Document_ВозвратОтПокупателяАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ДокументПродажи: string | null;
    СебестоимостьАвтомобиля: string | null;
    ДокументПродажи_Type: string | null;
}
export interface Document_ВозвратОтПокупателяАвтомобилей_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ДокументПродажи: string | null;
    ДокументПродажи_Type: string | null;
}
export interface Document_ВозвратПоставщику_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    Партия_Type: string | null;
}
export interface Document_ВозвратПоставщикуАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Партия: string | null;
    Партия_Type: string | null;
}
export interface Document_ВозвратПоставщикуАвтомобилей_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
}
export interface Document_ВыводИзОборотаКодовМаркировки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    Цена: string | null;
}
export interface Document_ВыводИзОборотаКодовМаркировки_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ВыводИзЭксплуатацииАвтомобилей_Активы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Автомобиль_Key: string | null;
    Сумма: string | null;
    Количество: string | null;
}
export interface Document_Выписка_Состав_RowType {
    Ref_Key: string;
    LineNumber: string;
    СтатьяДДС_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сделка: string | null;
    СуммаПриход: string | null;
    СуммаРасход: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    АвтоЗакрытиеСделок: boolean | null;
    КурсВалютыВзаиморасчетов: string | null;
    ПлатежноеПоручениеОснование: string | null;
    НазначениеПлатежа: string | null;
    КоррСчет_Key: string | null;
    ДокументПланирования: string | null;
    СуммаУслуг: string | null;
    ПроцентКомиссии: string | null;
    СуммаРазница: string | null;
    КодВидаДохода: string | null;
    Сделка_Type: string | null;
    ПлатежноеПоручениеОснование_Type: string | null;
    ДокументПланирования_Type: string | null;
}
export interface Document_Выписка_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
    ХарактеристикаНоменклатуры_Type: string | null;
}
export interface Document_Выписка_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ВыплатаЗарплаты_Сотрудники_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ДокументПланирования_Key: string | null;
    Сумма: string | null;
}
export interface Document_ЖалобаКлиента_Категории_RowType {
    Ref_Key: string;
    LineNumber: string;
    Категория_Key: string | null;
}
export interface Document_ЗаказВнутренний_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    Распределено: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ИдентификаторСтроки: string | null;
    Поставщик: string | null;
    КлючСтрокиПоставщика: string | null;
    СрокПоставкиВСтроке: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Document_ЗаказВнутренний_РаспределениеЗаказа_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ЗаказКодовМаркировки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    GTIN: string | null;
    КодТовара: string | null;
    Количество: string | null;
    РозничнаяЦена: string | null;
    СпособЗаполненияСерийногоНомера: string | null;
    СтатусУказанияСерии: number | null;
    КодТНВЭД_Key: string | null;
    СпособВыпускаВОборот: string | null;
    Модель: string | null;
    ТоварныйЗнак: string | null;
    СрокГодности: string | null;
}
export interface Document_ЗаказКодовМаркировки_СерийныеНомераКодовМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    СерийныйНомерМаркировки: string | null;
}
export interface Document_ЗаказНаАвтомобиль_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_ЗаказНаАвтомобиль_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_РеализацияАктивов_Активы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Количество: string | null;
}
export interface Document_ЗаказНаряд_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкладКомпании_Key: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
    УправляющийКод: string | null;
    СуммаСкидкиБонусами: string | null;
    ИсточникПродажи: string | null;
    Поставщик: string | null;
    СрокПоставкиВСтроке: string | null;
    КлючСтрокиПоставщика: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Document_ЗаказНаряд_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Работа_Key: string | null;
    ИдентификаторРаботы: string | null;
    Количество: string | null;
    Нормочас_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПримечаниеРаботыПечать: string | null;
    ПримечаниеРаботы: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ПакетРабот: string | null;
    НомерПакета: number | null;
    ПакетЗакрыт: boolean | null;
    УправляющийКод: string | null;
    СуммаСкидкиБонусами: string | null;
    ИсточникПродажи: string | null;
}
export interface Document_ЗаказНаряд_МатериалыЗаказчика_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
}
export interface Document_ЗаказНаряд_Исполнители_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторРаботы: string | null;
    Исполнитель_Key: string | null;
    Цех_Key: string | null;
    Процент: string | null;
}
export interface Document_ЗаказНаряд_Материалы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СкладКомпании_Key: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
    ИдентификаторРаботы: string | null;
}
export interface Document_ЗаказПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПримечаниеНоменклатура: string | null;
    Производитель_Key: string | null;
    Поставщик: string | null;
    ЗаказОтправленПоставщику: boolean | null;
    СрокПоставкиВСтроке: string | null;
    ИдентификаторСтроки: string | null;
    Ячейка_Key: string | null;
    КлючСтрокиПоставщика: string | null;
    _ЛВГ_ЗаказССайта_Key: string | null;
    _ЛВГ_АвиаПеревозка: boolean | null;
    _ЛВГ_ПрайсВПути_Key: string | null;
    Guid_Перемещения: string | null;
    ПеремещениеВПути_Key: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Document_ЗаказПоставщику_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Распределено: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    ПримечаниеНоменклатура: string | null;
    ПрайсЛист_Key: string | null;
    КлючСтрокиПоставщика: string | null;
    _ЛВГ_РегионПрайса: string | null;
    _ЛВГ_НазваниеПрайсЛиста: string | null;
}
export interface Document_ЗаказПоставщику_РаспределениеЗаказа_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя: string | null;
    ЗаказОтправленПоставщику: boolean | null;
    ПрайсЛист_Key: string | null;
    КлючСтрокиПоставщика: string | null;
    СрокПоставкиВСтроке: string | null;
    _ЛВГ_ПодразделениеПолучатель_Key: string | null;
    ЗаказПокупателя_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Document_ЗаказПоставщикуНаАвтомобиль_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_ЗакрытиеНакопительныхСумм_Накопления_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    Карточка_Key: string | null;
    ПериодНакопления: string | null;
    Подразделение_Key: string | null;
    Документ: string | null;
    ДокументТип: string | null;
    ДокументПредставление: string | null;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    СпособРаспределения: number | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    КоличествоТюмени: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление_РаспределениеТовара_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    _ЛВГ_Склад_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document__ЛВГ_ЗаявкаНаПоступление_ТюменскийТовар_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_Переоценка_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ЦенаСтарая: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
}
export interface Document_ЗакрытиеСмены_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    КоличествоПродано: string | null;
    КоличествоВозврат: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    МестоРазмещения_Key: string | null;
    КоличествоЧеков: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтавкаНДС_Key: string | null;
    ПроцентСкидки: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_ЗакрытиеСмены_Скидки_RowType {
    Ref_Key: string;
    LineNumber: string;
    СкидкаНаценка_Key: string | null;
    Сумма: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    КоличествоЧеков: string | null;
    Карточка_Key: string | null;
}
export interface Document_ЗакрытиеСмены_Контрагенты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Карточка_Key: string | null;
    ПлатежнаяКарта_Key: string | null;
    Сумма: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    КоличествоЧеков: string | null;
    КоличествоНоменклатуры: string | null;
}
export interface Document_ЗакрытиеСмены_Оплаты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Касса_Key: string | null;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
    СуммаВозврат: string | null;
    КоличествоЧеков: string | null;
    СуммаОплата: string | null;
    СуммаВозвратОплата: string | null;
    КоличествоЧековОплата: string | null;
}
export interface Document_ЗакрытиеСмены_Свойства_RowType {
    Ref_Key: string;
    LineNumber: string;
    Касса_Key: string | null;
    Свойство: string | null;
    Сумма: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    КоличествоЧеков: string | null;
    Свойство_Type: string | null;
}
export interface Document_ЗакрытиеСмены_Бонусы_RowType {
    Ref_Key: string;
    LineNumber: string;
    БонуснаяКарта_Key: string | null;
    БонуснаяПрограмма_Key: string | null;
    КоличествоНачисленныхБонусов: string | null;
    КоличествоСписанныхБонусов: string | null;
}
export interface Document_ЗакрытиеСмены_Возвраты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаНДС: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    МестоРазмещения_Key: string | null;
    КоличествоЧеков: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СтавкаНДС_Key: string | null;
    ПроцентСкидки: string | null;
    ДатаРеализации: string | null;
    НомерФискальногоЧека: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_ЗакрытиеСмены_ВозвратОплаты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Касса_Key: string | null;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
    КоличествоЧеков: string | null;
    СуммаОплата: string | null;
    КоличествоЧековОплата: string | null;
}
export interface Document_ЗакрытиеСмены_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ЗаменаВЗаказеПокупателя_Замены_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
}
export interface Document_ЗаменаВЗаказеПокупателя_ТоварыЗаменители_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторСтроки: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_ЗаявкаНаРемонт_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    Поставщик: string | null;
    СрокПоставкиВСтроке: string | null;
    КлючСтрокиПоставщика: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Document_ЗаявкаНаРемонт_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Работа_Key: string | null;
    ИдентификаторРаботы: string | null;
    Количество: string | null;
    Нормочас_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_ЗаявкаНаРемонт_МатериалыЗаказчика_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПримечаниеНоменклатураПечать: string | null;
    ПримечаниеНоменклатура: string | null;
}
export interface Document_ЗаявкаНаРемонт_Исполнители_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторРаботы: string | null;
    Исполнитель_Key: string | null;
    Цех_Key: string | null;
    Процент: string | null;
}
export interface Document_ЗаявкаНаРемонт_Планирование_RowType {
    Ref_Key: string;
    LineNumber: string;
    Авторабота_Key: string | null;
    РабочееМесто_Key: string | null;
    Исполнитель_Key: string | null;
    НачалоВыполнения: string | null;
    ОкончаниеВыполнения: string | null;
    Продолжительность: string | null;
}
export interface Document_ИзвлечениеТоваровИзПроизводства_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
}
export interface Document_ИзвлечениеТоваровИзПроизводства_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ИзменениеАссортиментаПодразделения_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Цена: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СтавкаНДС_Key: string | null;
    БазовыйАссортимент: boolean | null;
}
export interface Document_ИзменениеЦен_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ЦенаБазовая: string | null;
    ПроцентНаценки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    БазоваяЕдиницаИзмерения_Key: string | null;
    СуммаНаценки: string | null;
    _ЦенаМинимальная: string | null;
}
export interface Document_ИзменениеЦен_ПрайсЛисты_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрайсЛист_Key: string | null;
    ТегПозиции: string | null;
    Производитель_Key: string | null;
    Скидка: string | null;
    Наценка: string | null;
    ОкруглятьДо: string | null;
    АлгоритмРасчетаЦены: string | null;
}
export interface Document_ИзменениеЦенАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль: string | null;
    ВариантКомплектации_Key: string | null;
    ЦенаБазовая: string | null;
    ПроцентНаценки: string | null;
    Цена: string | null;
    СуммаНаценки: string | null;
    Автомобиль_Type: string | null;
}
export interface Document_Инвентаризация_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    КоличествоКнижн: string | null;
    КоличествоФакт: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ЦенаОтпускная: string | null;
    СуммаКнижн: string | null;
    СуммаФакт: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    НомерЛиста: number | null;
    СуммаОтпускнаяКнижн: string | null;
    СуммаОтпускнаяФакт: string | null;
    СуммаОтпускная: string | null;
    ГТД_Key: string | null;
    ГТДИзлишков_Key: string | null;
    Ячейка_Key: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
}
export interface Document_ИнвентаризацияАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    КоличествоУчет: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаУчет: string | null;
}
export interface Document_ИнвентаризацияОрдерногоСклада_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоУчет: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_ШтрихКод: string | null;
}
export interface Document_Инкассация_Оплаты_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты_Key: string | null;
    Сумма: string | null;
    СуммаВозврат: string | null;
}
export interface Document_КассовыйЧекКоррекции_Оплата_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты: string | null;
    Сумма: string | null;
}
export interface Document_Комплектация_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
}
export interface Document_Корректировка_ДвиженияКорректировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИмяРегистра: string | null;
    Представление: string | null;
    Использование: boolean | null;
}
export interface Document_ПоступлениеДопРасходов_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_ПоступлениеДопРасходов_ДокументыОснования_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДокументОснование: string | null;
    ДокументОснование_Type: string | null;
}
export interface Document_КорректировкаБонусов_БонусыКНачислению_RowType {
    Ref_Key: string;
    LineNumber: string;
    Карточка_Key: string | null;
    ДатаСписания: string | null;
    Количество: string | null;
    КоличествоКНачислению: string | null;
}
export interface Document_КорректировкаБонусов_БонусыКСписанию_RowType {
    Ref_Key: string;
    LineNumber: string;
    Карточка_Key: string | null;
    ДатаСписания: string | null;
    Количество: string | null;
    КоличествоКНачислению: string | null;
}
export interface Document_КорректировкаДолга_Состав_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДоговорВзаиморасчетов_Key: string | null;
    КурсВалютыВзаиморасчетов: string | null;
    Сделка: string | null;
    УвеличениеДолга: string | null;
    УменьшениеДолга: string | null;
    Сделка_Type: string | null;
}
export interface Document_КорректировкаЗаказаПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_КорректировкаПоступленияАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПоДокументуПоступления: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуПоступления_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуПоступления: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуПоступления: string | null;
    ГТД_Key: string | null;
    ГТДПоДокументуПоступления_Key: string | null;
    VIN: string | null;
    СуммаРазница: string | null;
    СуммаНДСРазница: string | null;
    СуммаВсегоРазница: string | null;
    ИзДокументаОснования: boolean | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаНДСДоКорректировки: string | null;
    Количество: string | null;
    КоличествоПоДокументуПоступления: string | null;
    КоличествоРазница: string | null;
}
export interface Document_КорректировкаРеализации_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПоДокументуРеализации: boolean | null;
    Подтверждение: boolean | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоДоКорректировки: string | null;
    КоличествоРазница: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияПоДокументуРеализации_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоДокументуРеализации: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаНДСДоКорректировки: string | null;
    СуммаНДСРазница: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаВсегоРазница: string | null;
    Источник: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
}
export interface Document_КорректировкаРеализации_Работы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПоДокументуРеализации: boolean | null;
    Подтверждение: boolean | null;
    Работа_Key: string | null;
    Количество: string | null;
    КоличествоПоДокументуРеализации: string | null;
    КоличествоДоКорректировки: string | null;
    КоличествоРазница: string | null;
    Нормочас_Key: string | null;
    Коэффициент: string | null;
    КоэффициентПоДокументуРеализации: string | null;
    КоэффициентРазница: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СтавкаНДСПоДокументуРеализации_Key: string | null;
    СуммаНДС: string | null;
    СуммаНДСПоДокументуРеализации: string | null;
    СуммаНДСДоКорректировки: string | null;
    СуммаНДСРазница: string | null;
    СуммаВсего: string | null;
    СуммаВсегоПоДокументуРеализации: string | null;
    СуммаВсегоДоКорректировки: string | null;
    СуммаВсегоРазница: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
}
export interface Document_КорректировкаРеализации_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
    Возврат: boolean | null;
}
export interface Document_НазначениеСкидокШапки_Скидки_RowType {
    Ref_Key: string;
    LineNumber: string;
    Скидка_Key: string | null;
    ФлагВытеснения: boolean | null;
    ЗначениеСкидки: string | null;
    Свойство: string | null;
    СуммаЧека: string | null;
    ДисконтнаяКарта_Key: string | null;
    СуммаНакопления: string | null;
    НачВремя: string | null;
    КонВремя: string | null;
    ДниНедели: string | null;
    ВидПрайсЛистаПодарка_Key: string | null;
    МаксимальнаяСуммаПодарка: string | null;
    СкладКомпании_Key: string | null;
    ИдентификаторСкидки: string | null;
    СкидкаНаТовары: boolean | null;
    СкидкаНаРаботы: boolean | null;
    Свойство_Type: string | null;
}
export interface Document_НачислениеЗарплаты_Сотрудники_RowType {
    Ref_Key: string;
    LineNumber: string;
    Контрагент_Key: string | null;
    Должность_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    НачислениеУдержание_Key: string | null;
    БазоваяСумма: string | null;
    Отработано: string | null;
    Сумма: string | null;
    ОснованиеНачисления: string | null;
}
export interface Document_ОбслуживаниеАктива_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Партия_Type: string | null;
}
export interface Document_ОбслуживаниеАктива_ОприходованныеЦенности_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    КоличествоБазовое: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
}
export interface Document_Опрос_Вопросы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Вопрос_Key: string | null;
    Ответ: string | null;
    ТиповойОтвет: string | null;
    Раздел_Key: string | null;
    ТиповойОтвет_Type: string | null;
}
export interface Document_Опрос_СоставнойОтвет_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВопросВладелец_Key: string | null;
    Вопрос_Key: string | null;
    Ответ: string | null;
    ТиповойОтвет: string | null;
    НомерСтрокиВТаблице: string | null;
    ТиповойОтвет_Type: string | null;
}
export interface Document_ОтчетКомиссионераЗаАвтомобили_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Вознаграждение: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
}
export interface Document_ОтчетКомиссионераЗаАвтомобили_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Вознаграждение: string | null;
}
export interface Document_ОтчетКомитенту_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПродажи: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Вознаграждение: string | null;
    ДокументПоступления: string | null;
    ДокументРеализации_Key: string | null;
    ГТД_Key: string | null;
    ДокументПоступления_Type: string | null;
}
export interface Document_ОтчетКомитентуЗаАвтомобили_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаПродажи: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Вознаграждение: string | null;
    ДокументПоступления: string | null;
    ДокументПоступления_Type: string | null;
}
export interface Document_Перемаркировка_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    КодТНВЭД_Key: string | null;
    НоменклатураНовая_Key: string | null;
    ХарактеристикаНоменклатурыНовая_Key: string | null;
    КодМаркировкиНовый: string | null;
    Оплачен: string | null;
    ДатаПеремаркировки: string | null;
    ВидДокументаРегистрации: string | null;
    НомерДокументаСоответствия: string | null;
    ДатаДокументаСоответствия: string | null;
    ВидПервичногоДокумента: string | null;
    НаименованиеПервичногоДокумента: string | null;
    ДатаПервичногоДокумента: string | null;
    НомерПервичногоДокумента: string | null;
}
export interface Document_ПеремещениеАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ГТД_Key: string | null;
}
export interface Document_ПеремещениеАктивов_Активы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Количество: string | null;
}
export interface Document_ПеремещениеНезавершенногоПроизводства_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
}
export interface Document_ПеремещениеНезавершенногоПроизводства_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ПеремещениеРезервов_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    МестоРазмещения_Key: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПеремещениеТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Партия: string | null;
    ПроцентНаценки: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ЯчейкаОтправитель_Key: string | null;
    ЯчейкаПолучатель_Key: string | null;
    СпособРаспределения: number | null;
    _ЛВГ_ТекстЗаказ: string | null;
    _ЛВГ_ВладелецПартии: string | null;
    Партия_Type: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПеремещениеТоваров_РаспределениеТовара_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПеремещениеТоваровВПроизводство_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    Партия_Type: string | null;
}
export interface Document_ПеремещениеТоваровВПроизводство_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ПереоценкаАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    ЦенаСтарая: string | null;
    Сумма: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
}
export interface Document_ПереразмещениеАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Ячейка_Key: string | null;
    ЯчейкаНовая_Key: string | null;
}
export interface Document_ПересортицаТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    НоменклатураРасход_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    ЕдиницаИзмеренияРасход_Key: string | null;
    Количество: string | null;
    КоличествоРасход: string | null;
    Коэффициент: string | null;
    КоэффициентРасход: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ХарактеристикаНоменклатурыРасход_Key: string | null;
    ЦенаРозничнаяРасход: string | null;
    СуммаРозничнаяРасход: string | null;
    ПонижениеСортности: boolean | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ГТДРасход_Key: string | null;
    Цена: string | null;
    Сумма: string | null;
    Ячейка_Key: string | null;
    ЯчейкаРасход_Key: string | null;
    Партия_Type: string | null;
}
export interface Document_ПланПоступленияДС_Платежи_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДатаПлатежа: string | null;
    Описание: string | null;
    Сумма: string | null;
}
export interface Document_ПланФакт_Показатели_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидАналитикиПланирования1: string | null;
    ВидАналитикиПланирования2: string | null;
    ПоказательПлана1: string | null;
    ПоказательПлана2: string | null;
    ПоказательПлана3: string | null;
    ВидАналитикиПланирования1_Type: string | null;
    ВидАналитикиПланирования2_Type: string | null;
}
export interface Document_ПланФакт_ПараметрыПлана_RowType {
    Ref_Key: string;
    LineNumber: string;
    ВидПараметра_Key: string | null;
    ЗначениеПараметра: string | null;
    ЗначениеПараметра_Type: string | null;
}
export interface Document_ПоступлениеАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ГТД_Key: string | null;
    АвтомобильБезЗаказа: boolean | null;
    ЗаказНаАвтомобиль_Key: string | null;
    АвтомобильБУ: boolean | null;
    VIN: string | null;
}
export interface Document_ПоступлениеАвтомобилей_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_ПоступлениеТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    СпособРаспределения: number | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    КоличествоТюмени: string | null;
    ИдентификаторТовара: string | null;
    ПодразделениеКомпании_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПоступлениеТоваров_РаспределениеТовара_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщика_Key: string | null;
    ЗаказПокупателя: string | null;
    Количество: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПоступлениеТоваров_ТюменскийТовар_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ЗаказПокупателя: string | null;
    ГТД_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ЗаказНаряд_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_ПоступлениеТоваров_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
    Подтверждено: boolean | null;
}
export interface Document_ПриходныйСкладскойОрдер_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
}
export interface Document_ПриходныйСкладскойОрдерНаАвтомобили_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Ячейка_Key: string | null;
}
export interface Document_РабочийЛист_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_РабочийЛист_ДругиеВарианты_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ЗаказНаАвтомобиль_Key: string | null;
    Модель_Key: string | null;
    ВариантКомплектации_Key: string | null;
    Цвет_Key: string | null;
    Интерьер_Key: string | null;
}
export interface Document_РабочийЛист_Возражения_RowType {
    Ref_Key: string;
    LineNumber: string;
    Возражение_Key: string | null;
    Основное: boolean | null;
}
export interface Document_РабочийЛист_Пользователи_RowType {
    Ref_Key: string;
    LineNumber: string;
    Пользователь_Key: string | null;
}
export interface Document_РабочийЛистОтделаСтрахования_ВариантыСтрахования_RowType {
    Ref_Key: string;
    LineNumber: string;
    ОбъектСтрахования: string | null;
    ВидСтрахования: string | null;
    ПрограммаСтрахования_Key: string | null;
    Страховщик_Key: string | null;
    СтраховаяСумма: string | null;
    Тариф: string | null;
    СуммаБрутто: string | null;
    СуммаНетто: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    ПроцентКомиссии: string | null;
    СуммаКомиссии: string | null;
    СуммаПремии: string | null;
    ЭтоПролонгация: boolean | null;
    Примечание: string | null;
    ОбъектСтрахования_Type: string | null;
}
export interface Document_Разукомплектация_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ПроцентНаценки: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
}
export interface Document_РаспределениеЗаказаПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ЗаказПоставщику: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПоставщику_Type: string | null;
}
export interface Document_Рассылка_Получатели_RowType {
    Ref_Key: string;
    LineNumber: string;
    SMS_Key: string | null;
    Адрес: string | null;
    АдресЭлектроннойПочты: string | null;
    КодГруппыАдреса: string | null;
    Опрос_Key: string | null;
    Отказ: boolean | null;
    Получатель_Key: string | null;
    Представление: string | null;
    РезультатОбработкиЗвонка: string | null;
    Событие_Key: string | null;
    Телефон: string | null;
    ЭлектронноеПисьмо_Key: string | null;
    ЖалобаКлиента_Key: string | null;
}
export interface Document_Рассылка_ПрикрепленныеФайлы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Файл_Base64Data: string | null;
    Размер: string | null;
    Файл_Type: string | null;
    Файл: string | null;
}
export interface Document_РасходныйСкладскойОрдер_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    КоличествоБазовое: string | null;
    Ячейка_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_РасходныйСкладскойОрдерНаАвтомобили_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    Ячейка_Key: string | null;
}
export interface Document_РеализацияАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    ИдентификаторАвтомобиля: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    АвтомобильБезЗаказа: boolean | null;
    ЗаказНаАвтомобиль_Key: string | null;
    СебестоимостьАвтомобиля: string | null;
}
export interface Document_РеализацияАвтомобилей_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_РезервированиеАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    РезервироватьБезЗаказа: boolean | null;
    СрокСнятияРезерва: string | null;
}
export interface Document_РезервированиеЗаказовПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    МестоРазмещения_Key: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_СнятиеРаспределенияЗаказовПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    ЗаказПоставщика: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    _ЛВГ_Комментарий: string | null;
    ЗаказПоставщика_Type: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_СнятиеРезервовЗаказовПокупателя_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    МестоРазмещения_Key: string | null;
    ЗаказПокупателя: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document_СписаниеАвтомобилей_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    Автомобиль_Key: string | null;
    Количество: string | null;
    ДокументПередачи: string | null;
    ДокументПередачи_Type: string | null;
}
export interface Document_СписаниеАктивов_Активы_RowType {
    Ref_Key: string;
    LineNumber: string;
    ПрочийАктив_Key: string | null;
    Количество: string | null;
}
export interface Document_СписаниеКодовМаркировки_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    КодМаркировки: string | null;
    ПричинаСписания: string | null;
}
export interface Document_СписаниеТоваров_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ДокументПередачи: string | null;
    Партия: string | null;
    ГТД_Key: string | null;
    ЦенаРозничная: string | null;
    СуммаРозничная: string | null;
    Ячейка_Key: string | null;
    ИдентификаторТовара: string | null;
    ДокументПередачи_Type: string | null;
    Партия_Type: string | null;
}
export interface Document_СписаниеТоваров_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_СтраховойПолис_ЛицаДопущенныеКУправлениюТС_RowType {
    Ref_Key: string;
    LineNumber: string;
    ЛицоДопущенное_Key: string | null;
    ВодительскоеУдостоверение_Key: string | null;
    ГодНачалаВодительскогоСтажа: string | null;
    ВодительскийСтаж: number | null;
}
export interface Document_СчетНаОплатуЗаАвтомобили_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Автомобиль: string | null;
    ВариантКомплектации_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СуммаВсего: string | null;
    Комментарий: string | null;
    СебестоимостьАвтомобиля: string | null;
    Автомобиль_Type: string | null;
}
export interface Document_СчетНаОплатуЗаАвтомобили_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
}
export interface Document_СчетОтПоставщика_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаВсего: string | null;
    Комментарий: string | null;
}
export interface Document_СчетОтПоставщикаЗаАвтомобили_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Автомобиль: string | null;
    ВариантКомплектации_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    Комментарий: string | null;
    Автомобиль_Type: string | null;
}
export interface Document_СчетОтПоставщикаЗаАвтомобили_Опции_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторАвтомобиля: string | null;
    Опция_Key: string | null;
    Количество: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
}
export interface Document_СчетФактураВыданный_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ГТД_Key: string | null;
    Партия: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения_Type: string | null;
    Партия_Type: string | null;
}
export interface Document_СчетФактураПолученный_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура: string | null;
    Количество: string | null;
    ЕдиницаИзмерения: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ГТД_Key: string | null;
    Номенклатура_Type: string | null;
    ЕдиницаИзмерения_Type: string | null;
}
export interface Document_ЗаказПокупателяССайта_AlfaAvto1C_ru_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Артикул: string | null;
    НаименованиеПроизводителя: string | null;
    ТоварНаименование: string | null;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    Цена: string | null;
    ЗакупочнаяЦена: string | null;
    СуммаВсего: string | null;
    СрокПоставкиВСтроке: string | null;
    IDСайта: string | null;
    ИдентификаторСтроки: string | null;
    Отказ: boolean | null;
    ПоставщикНаименование: string | null;
    ПоставщикИНН: string | null;
    Поставщик_Key: string | null;
    _ЛВГ_КодПрайсЛиста: string | null;
    _ЛВГ_СрокПоставкиЧисло: string | null;
    _ЛВГ_Price_id: string | null;
    _ЛВГ_Псевдоним_Key: string | null;
    _ЛВГ_НаименованиеПрайса: string | null;
    _ЛВГ_АвиаПеревозка: boolean | null;
    _ЛВГ_НаличиеПоЗапросу: boolean | null;
    _ЛВГ_МинСуммаЗаказа: string | null;
    _ЛВГ_ТекущаяСуммаЗаказа_Строка: string | null;
    _ЛВГ_ПрайсВПути_Key: string | null;
    Guid_Перемещения: string | null;
    ПеремещениеВПути_Key: string | null;
    _ЛВГ_Price_id_Type: string | null;
}
export interface Document__ЛВГ_ЗаявкаНаЗаказПоставщику_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    Резерв: string | null;
    Распределено: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    СуммаВсего: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ИдентификаторСтроки: string | null;
    Поставщик: string | null;
    КлючСтрокиПоставщика: string | null;
    СрокПоставкиВСтроке: string | null;
    Поставщик_Type: string | null;
    СрокПоставкиВСтроке_Type: string | null;
}
export interface Document__ЛВГ_ЗаявкаНаЗаказПоставщику_РаспределениеЗаказа_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЗаказПокупателя: string | null;
    ЗаказПокупателя_Type: string | null;
}
export interface Document__ЛВГ_ЗаданиеВодителю_Расходники_RowType {
    Ref_Key: string;
    LineNumber: string;
    Расходник_Key: string | null;
}
export interface Document__ЕТС_Доставка_РСО_RowType {
    Ref_Key: string;
    LineNumber: string;
    ДокРСО_Key: string | null;
}
export interface Document_ТаможеннаяДекларацияИмпорт_Разделы_RowType {
    Ref_Key: string;
    LineNumber: string;
    НомерРаздела: number | null;
    ТаможеннаяСтоимость: string | null;
    СтавкаПошлины: string | null;
    СуммаПошлины: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    Склад_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    НомерДляСФ: string | null;
}
export interface Document_ТаможеннаяДекларацияИмпорт_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    НомерРаздела: number | null;
    Номенклатура_Key: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Количество: string | null;
    КоличествоБазовое: string | null;
    ТаможеннаяСтоимость: string | null;
    СуммаПошлины: string | null;
    СуммаНДС: string | null;
    Партия: string | null;
    Склад_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    НомерДляСФ: string | null;
    ГТД_Key: string | null;
    Партия_Type: string | null;
}
export interface Document_ТаможеннаяДекларацияИмпорт_Автомобили_RowType {
    Ref_Key: string;
    LineNumber: string;
    НомерРаздела: number | null;
    Автомобиль_Key: string | null;
    ТаможеннаяСтоимость: string | null;
    СуммаПошлины: string | null;
    СуммаНДС: string | null;
    Склад_Key: string | null;
    СтранаПроисхождения_Key: string | null;
    НомерДляСФ: string | null;
    ГТД_Key: string | null;
}
export interface Document_УРВ_Табель_Сотрудники_RowType {
    Ref_Key: string;
    LineNumber: string;
    Сотрудник_Key: string | null;
    Дата: string | null;
    ВидИнтервала_Key: string | null;
    Часы: string | null;
}
export interface Document_ЧекНаОплату_Товары_RowType {
    Ref_Key: string;
    LineNumber: string;
    Номенклатура_Key: string | null;
    Количество: string | null;
    ЕдиницаИзмерения_Key: string | null;
    Коэффициент: string | null;
    Цена: string | null;
    Сумма: string | null;
    ПроцентСкидки: string | null;
    СуммаСкидки: string | null;
    СкидкаНаТовар_Key: string | null;
    ПроцентСкидкиСтроки: string | null;
    СуммаСкидкиСтроки: string | null;
    СтавкаНДС_Key: string | null;
    СуммаНДС: string | null;
    ХарактеристикаНоменклатуры_Key: string | null;
    СуммаОплаты: string | null;
    СуммаВсего: string | null;
    СуммаСкидкиБонусами: string | null;
    СебестоимостьАвтомобиля: string | null;
    ГТД_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    ИдентификаторТовара: string | null;
}
export interface Document_ЧекНаОплату_Оплаты_RowType {
    Ref_Key: string;
    LineNumber: string;
    ТипОплаты_Key: string | null;
    ТипПлатежнойКарты_Key: string | null;
    Карточка_Key: string | null;
    Контрагент_Key: string | null;
    ДоговорВзаиморасчетов_Key: string | null;
    Сумма: string | null;
}
export interface Document_ЧекНаОплату_КодыМаркировки_RowType {
    Ref_Key: string;
    LineNumber: string;
    ИдентификаторТовара: string | null;
    КодМаркировки: string | null;
}
export interface Document_ЭлектронноеПисьмо_Получатели_RowType {
    Ref_Key: string;
    LineNumber: string;
    АдресЭлектроннойПочты: string | null;
    Представление: string | null;
    СсылкаНаОбъект_Key: string | null;
    КодГруппыАдреса: string | null;
}
export interface Document_ЭлектронноеПисьмо_ПрикрепленныеФайлы_RowType {
    Ref_Key: string;
    LineNumber: string;
    Имя: string | null;
    Файл_Base64Data: string | null;
    Размер: string | null;
    Файл_Type: string | null;
    Файл: string | null;
}
