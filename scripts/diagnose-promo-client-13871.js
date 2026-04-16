/**
 * Диагностика: почему клиент (company_department) не попал в акцию
 * «Сцепление для новых клиентов 2.0» (логика как в promotions-config + realization.summary).
 *
 * Запуск:
 *   node scripts/diagnose-promo-client-13871.js
 *   node scripts/diagnose-promo-client-13871.js --env .env.production
 */

'use strict';

const { Client } = require('pg');
const fs = require('fs');

const CLIENT_ID = 13871;
const WIRKSAM_BRAND_ID = 344903;
const WIRKSAM_CLUTCH_GROUP_ID = 6;
const DOC_TYPES = [7, 10];

const INCLUDE_FROM = '2026-04-01T00:00:00.000Z';
const INCLUDE_TO = '2026-04-30T23:59:59.999Z';
const EXCLUDE_FROM = '2025-04-01T00:00:00.000Z';
const EXCLUDE_TO = '2026-03-31T23:59:59.999Z';

const ENV_FILE = process.argv.includes('--env')
	? process.argv[process.argv.indexOf('--env') + 1]
	: '.env.development';

function loadEnv(filePath) {
	if (!fs.existsSync(filePath)) {
		console.warn(`[warn] env file not found: ${filePath}, using process.env`);
		return;
	}
	const lines = fs.readFileSync(filePath, 'utf-8').split('\n');
	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eqIdx = trimmed.indexOf('=');
		if (eqIdx === -1) continue;
		const key = trimmed.slice(0, eqIdx).trim();
		const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
		if (!(key in process.env)) {
			process.env[key] = val;
		}
	}
}

loadEnv(ENV_FILE);

const DB_CONFIG = {
	host: process.env.CFG_DB_HOST || '10.0.30.14',
	user: process.env.CFG_DB_USERNAME || 'postgres',
	password: process.env.CFG_DB_PASSWORD,
	database: process.env.CFG_DB_DATABASE,
	port: parseInt(process.env.CFG_DB_PORT || '5432', 10),
};

/** Автор — не руководитель подразделения (как userFilter isHead: false). */
const AUTHOR_NOT_HEAD_SQL = `NOT EXISTS (
  SELECT 1 FROM mngr.department d
  WHERE d.head_user_id = author.id
)`;

async function main() {
	if (!DB_CONFIG.password || !DB_CONFIG.database) {
		console.error('Нет CFG_DB_PASSWORD или CFG_DB_DATABASE в окружении.');
		process.exit(1);
	}

	const pg = new Client(DB_CONFIG);
	await pg.connect();
	console.log(`Подключено: ${DB_CONFIG.user}@${DB_CONFIG.host}/${DB_CONFIG.database} (env: ${ENV_FILE})\n`);

	try {
		const r0 = await pg.query(
			`SELECT cd.id,
        c.id AS company_id,
        c.name AS company_name
      FROM cstmr.company_department cd
      JOIN cstmr.company c ON c.id = cd.company_id
      WHERE cd.id = $1`,
			[CLIENT_ID],
		);
		if (r0.rows.length === 0) {
			console.log(`Клиент company_department id=${CLIENT_ID} не найден в cstmr.company_department.`);
			return;
		}
		console.log('--- Карточка клиента ---');
		console.log(r0.rows[0]);

		const rLines = await pg.query(
			`
      SELECT
        real.id AS realization_id,
        real.period,
        real.document_type_id,
        real.author_id,
        (SELECT COUNT(*) FROM mngr.department d WHERE d.head_user_id = author.id) > 0 AS author_is_head,
        rp.sum::numeric AS line_sum,
        p.id AS product_id,
        p.brand_id,
        p.product_group_id
      FROM ordr.realization real
      JOIN ordr.realization_product rp ON rp.realization_id = real.id
      JOIN prdt.product p ON p.id = rp.product_id
      LEFT JOIN mngr."user" author ON author.id = real.author_id
      WHERE real.company_department_id = $1
        AND real.document_type_id = ANY($2::int[])
        AND real.period >= $3::timestamptz AND real.period <= $4::timestamptz
        AND p.brand_id = $5
        AND p.product_group_id = $6
      ORDER BY real.period, real.id
      `,
			[CLIENT_ID, DOC_TYPES, INCLUDE_FROM, INCLUDE_TO, WIRKSAM_BRAND_ID, WIRKSAM_CLUTCH_GROUP_ID],
		);
		console.log('\n--- Строки реализации (апрель 2026, Wirksam brand + group 6, типы 7/10) ---');
		if (rLines.rows.length === 0) {
			console.log('Нет ни одной подходящей строки → в include-summary клиент не попадёт (нет продаж в периоде по фильтру).');
		} else {
			console.table(rLines.rows);
		}

		const rInclude = await pg.query(
			`
      SELECT
        SUM(rp.sum::numeric) AS sum_total,
        COUNT(*) AS line_count
      FROM ordr.realization real
      JOIN ordr.realization_product rp ON rp.realization_id = real.id
      JOIN prdt.product p ON p.id = rp.product_id
      LEFT JOIN mngr."user" author ON author.id = real.author_id
      WHERE real.company_department_id = $1
        AND real.document_type_id = ANY($2::int[])
        AND real.period >= $3::timestamptz AND real.period <= $4::timestamptz
        AND p.brand_id = $5
        AND p.product_group_id = $6
        AND (${AUTHOR_NOT_HEAD_SQL})
      `,
			[CLIENT_ID, DOC_TYPES, INCLUDE_FROM, INCLUDE_TO, WIRKSAM_BRAND_ID, WIRKSAM_CLUTCH_GROUP_ID],
		);
		const includeSum = Number(rInclude.rows[0]?.sum_total || 0);
		const includeOk = includeSum >= 1;
		console.log('\n--- Агрегат «include» (как clients + includeSummaryFilters: только автор НЕ head) ---');
		console.log({ sum_total: includeSum, line_count: rInclude.rows[0]?.line_count, passes_min_sum_1: includeOk });

		const rExclude = await pg.query(
			`
      SELECT SUM(rp.sum::numeric) AS sum_total, COUNT(*) AS line_count
      FROM ordr.realization real
      JOIN ordr.realization_product rp ON rp.realization_id = real.id
      JOIN prdt.product p ON p.id = rp.product_id
      WHERE real.company_department_id = $1
        AND real.document_type_id = ANY($2::int[])
        AND real.period >= $3::timestamptz AND real.period <= $4::timestamptz
        AND p.brand_id = $5
        AND p.product_group_id = $6
      `,
			[CLIENT_ID, DOC_TYPES, EXCLUDE_FROM, EXCLUDE_TO, WIRKSAM_BRAND_ID, WIRKSAM_CLUTCH_GROUP_ID],
		);
		const exSum = Number(rExclude.rows[0]?.sum_total || 0);
		const excluded = exSum >= 1;
		console.log('\n--- Агрегат «exclude» (год до акции, любой автор, minSum 1) ---');
		console.log({
			period: `${EXCLUDE_FROM} … ${EXCLUDE_TO}`,
			sum_total: exSum,
			line_count: rExclude.rows[0]?.line_count,
			client_in_exclude_set: excluded,
		});
		if (excluded) {
			const rExLines = await pg.query(
				`
        SELECT real.id AS realization_id, real.period, real.author_id, rp.sum::numeric AS line_sum
        FROM ordr.realization real
        JOIN ordr.realization_product rp ON rp.realization_id = real.id
        JOIN prdt.product p ON p.id = rp.product_id
        WHERE real.company_department_id = $1
          AND real.document_type_id = ANY($2::int[])
          AND real.period >= $3::timestamptz AND real.period <= $4::timestamptz
          AND p.brand_id = $5 AND p.product_group_id = $6
        ORDER BY real.period
        `,
				[CLIENT_ID, DOC_TYPES, EXCLUDE_FROM, EXCLUDE_TO, WIRKSAM_BRAND_ID, WIRKSAM_CLUTCH_GROUP_ID],
			);
			console.log('Строки в окне exclude:');
			console.table(rExLines.rows);
		}

		console.log('\n========== ВЕРДИКТ (шаг clients() для type=client) ==========');
		if (!includeOk) {
			console.log(
				'Клиент НЕ в списке кандидатов: в апреле 2026 нет суммы ≥1 по Wirksam+группе 6 от авторов с isHead=false.\n' +
					'Если строки в таблице выше есть, но author_is_head = true для всех — продажи только от руководителей ОП, в акции не участвуют.',
			);
		} else if (excluded) {
			console.log(
				'Клиент отфильтрован exclude: за год до апреля 2026 уже была выручка ≥1 по Wirksam+группе 6 (любой автор) → не «новый».',
			);
		} else {
			console.log(
				'По правилам отбора clients(include, exclude) клиент ДОЛЖЕН попадать в кандидаты.\n' +
					'Если в UI всё равно нет — смотрите второй запрос summary (другой период в UI, кэш, или расхождение дат в конфиге).',
			);
		}
	} finally {
		await pg.end();
	}
}

main().catch(e => {
	console.error(e);
	process.exit(1);
});
