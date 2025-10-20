import { Injectable } from '@nestjs/common';
import { ClientStatDayOutput } from '../model/client-stat-day.output';

@Injectable()
export class ClientStatDayOutputMapper {
	entityToOutput(clientId: number, row: any): ClientStatDayOutput {
		const num = (v: any): number => {
			if (v === null || v === undefined) return 0;
			const n = typeof v === 'string' ? parseFloat(v) : Number(v);
			return Number.isFinite(n) ? n : 0;
		};
		return {
			clientId,
			hitSum: num(row.hitSum),
			hitCount: row.hitCount,
			orderSum: num(row.orderSum),
			orderCount: row.orderCount,
			saleSum: num(row.saleSum),
			saleCostSum: num(row.saleCostSum),
			accountsReceivable: num(row.accountsReceivable),
			outstandingReceivables: num(row.outstandingReceivables),
			forthcomingReceivables: num(row.forthcomingReceivables),
			daysAccountsReceivable: row.daysAccountsReceivable,
			daysPastDue: row.daysPastDue,
			callCount: row.callCount,
			callDuration: row.callDuration,
			cashInflow: num(row.cashInflow),
			taskCntManual: row.taskCntManual,
			taskCntDoneManual: row.taskCntDoneManual,
			taskCntExpiredManual: row.taskCntExpiredManual,
			taskCntAuto: row.taskCntAuto,
			taskCntDoneAuto: row.taskCntDoneAuto,
			taskCntExpiredAuto: row.taskCntExpiredAuto,
			hitsCount: row.hitsCount,
			hitsPrice: num(row.hitsPrice),
			hitsUniqCount: row.hitsUniqCount,
			hitsUniqPrice: num(row.hitsUniqPrice),
			hitsNalCount: row.hitsNalCount,
			hitsNalPrice: num(row.hitsNalPrice),
			hitsUniqNalCount: row.hitsUniqNalCount,
			hitsUniqNalPrice: num(row.hitsUniqNalPrice),
			ordersCount: row.ordersCount,
			ordersSum: num(row.ordersSum),
			hitsOrderedCount: row.hitsOrderedCount,
			hitsOrderedSum: num(row.hitsOrderedSum),
			orderUniqNalPrice: num(row.orderUniqNalPrice),
			hitsMobile: row.hitsMobile,
			orderSumFast: num(row.orderSumFast),
			hitsUniqNalPriceFast: num(row.hitsUniqNalPriceFast),
		};
	}
}
