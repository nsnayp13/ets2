import { Injectable, Logger } from '@nestjs/common';
import { Request } from 'express';
import { Observable, Subject, merge, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { JSONRPCMessage } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import {
  RealizationService,
  DepartmentService,
  UserRepository,
  ClientRepository,
  RealizationSummaryFilterType,
} from '@ets/service';
import { GroupBy } from '@ets/types/ts';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserEntity } from '@ets/service';
import { DepartmentEntity } from '@ets/service';
import { ClientEntity } from '@ets/service';

// Custom transport for NestJS SSE
class NestSseTransport {
  private messageSubject = new Subject<JSONRPCMessage>();
  public readonly messages$ = this.messageSubject.asObservable();

  onclose?: () => void;
  onerror?: (error: Error) => void;
  onmessage?: (message: JSONRPCMessage) => void;

  constructor(public readonly sessionId: string) {}

  async start(): Promise<void> {}

  async close(): Promise<void> {
    this.messageSubject.complete();
    if (this.onclose) {
      this.onclose();
    }
  }

  async send(message: JSONRPCMessage): Promise<void> {
    this.messageSubject.next(message);
  }

  async handleIncomingMessage(message: JSONRPCMessage) {
    if (this.onmessage) {
      this.onmessage(message);
    }
  }
}

interface McpSession {
  server: McpServer;
  transport: NestSseTransport;
  authToken?: string;
}

const GROUP_BY_MAP: Record<string, GroupBy> = {
  AUTHOR: GroupBy.AUTHOR,
  MONTH: GroupBy.MONTH,
  BRAND: GroupBy.BRAND,
  PRODUCT: GroupBy.PRODUCT,
  DEPARTMENT: GroupBy.DEPARTMENT,
  SECTION: GroupBy.SECTION,
  CLIENT: GroupBy.CLIENT,
  DAY: GroupBy.DAY,
  YEAR: GroupBy.YEAR,
  GROUP: GroupBy.GROUP,
};

@Injectable()
export class McpService {
  private readonly logger = new Logger(McpService.name);
  private sessions = new Map<string, McpSession>();

  constructor(
    private readonly realizationService: RealizationService,
    private readonly departmentService: DepartmentService,
    private readonly userRepository: UserRepository,
    private readonly clientRepository: ClientRepository,
    private readonly em: EntityManager,
  ) {}

  handleSseConnection(req: Request): Observable<MessageEvent> {
    const sessionId = uuidv4();
    const authToken = req.headers.authorization as string | undefined;

    this.logger.log(`New SSE connection: ${sessionId}`);

    const transport = new NestSseTransport(sessionId);
    const server = new McpServer(
      {
        name: 'ets-mcp-server',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.sessions.set(sessionId, { server, transport, authToken });

    this.registerTools(server);

    server.connect(transport as any);

    const mcpStream = transport.messages$.pipe(
      map(
        (message) =>
          ({
            data: message,
            type: 'message',
          }) as MessageEvent
      )
    );

    const endpointEvent = of({
      type: 'endpoint',
      data: `/mcp/message?sessionId=${sessionId}`,
    } as MessageEvent);

    req.on('close', () => {
      this.logger.log(`SSE connection closed: ${sessionId}`);
      this.sessions.delete(sessionId);
      server.close();
    });

    return merge(endpointEvent, mcpStream);
  }

  async handleMessage(sessionId: string, message: JSONRPCMessage) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      this.logger.warn(`Session not found: ${sessionId}`);
      throw new Error('Session not found');
    }
    await session.transport.handleIncomingMessage(message);
    return { status: 'ok' };
  }

  private registerTools(server: McpServer) {
    // --- 1. Статистика продаж по менеджерам и подразделениям за период ---
    const realizationFilterSchema = z.object({
      filter: z
        .object({
          period: z
            .array(z.string())
            .length(2)
            .optional()
            .describe(
              'Период: две даты в ISO 8601. Пример: ["2025-01-01T00:00:00.000Z", "2025-01-31T23:59:59.999Z"]'
            ),
          groupBy: z
            .array(z.string())
            .optional()
            .describe(
              'Группировка: AUTHOR (по менеджеру), DEPARTMENT (по подразделению), MONTH, DAY, YEAR и др.'
            ),
          departmentIds: z.array(z.number()).optional(),
          authorIds: z.array(z.number()).optional(),
          onlyWorkDays: z.boolean().optional(),
        })
        .optional(),
    });

    this.registerTool(
      server,
      'getRealizationSummary',
      {
        title: 'Статистика продаж по менеджерам и подразделениям за период',
        description:
          'Возвращает сводку по реализациям: sum, margin, costsum, profit. ' +
          'Группировка по менеджерам (AUTHOR), по подразделениям (DEPARTMENT), по периоду (MONTH/DAY/YEAR).',
        inputSchema: realizationFilterSchema,
      },
      async (args: z.infer<typeof realizationFilterSchema>) => {
        try {
          const { filter } = args;
          const serviceFilter: RealizationSummaryFilterType = {};

          if (filter?.period && filter.period.length === 2) {
            serviceFilter.period = [
              new Date(filter.period[0]),
              new Date(filter.period[1]),
            ];
          }
          if (filter?.groupBy?.length) {
            serviceFilter.groupBy = filter.groupBy
              .map((s) => GROUP_BY_MAP[s.toUpperCase()])
              .filter(Boolean);
          }
          if (filter?.departmentIds?.length) {
            serviceFilter.departmentIds = filter.departmentIds;
          }
          if (filter?.authorIds?.length) {
            serviceFilter.authorIds = filter.authorIds;
          }
          if (filter?.onlyWorkDays != null) {
            serviceFilter.onlyWorkDays = filter.onlyWorkDays;
          }

          const summary = await this.realizationService.summary(serviceFilter);
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(summary, null, 2) },
            ],
          };
        } catch (err: any) {
          this.logger.error(`getRealizationSummary: ${err?.message}`);
          return {
            content: [{ type: 'text' as const, text: `Error: ${err?.message}` }],
            isError: true,
          };
        }
      }
    );

    // --- 2. Список менеджеров (users с ролью 34) ---
    const managersFilterSchema = z.object({
      roleIds: z
        .array(z.number())
        .optional()
        .default([34])
        .describe('ID ролей для фильтра (по умолчанию 34 — менеджеры)'),
    });

    this.registerTool(
      server,
      'getManagers',
      {
        title: 'Список менеджеров',
        description:
          'Возвращает список пользователей (менеджеров) с фильтром по ролям. По умолчанию роль id 34.',
        inputSchema: managersFilterSchema,
      },
      async (args: z.infer<typeof managersFilterSchema>) => {
        try {
          const roleIds = args.roleIds?.length ? args.roleIds : [34];
          const users = await this.userRepository.filter({ roleIds });
          const list = users.map((u: UserEntity) => ({
            id: u.id,
            name: u.name,
            lastName: u.lastName,
            secondName: u.secondName,
            active: u.active,
          }));
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(list, null, 2) },
            ],
          };
        } catch (err: any) {
          this.logger.error(`getManagers: ${err?.message}`);
          return {
            content: [{ type: 'text' as const, text: `Error: ${err?.message}` }],
            isError: true,
          };
        }
      }
    );

    // --- 3. Список подразделений ---
    const departmentsSchema = z.object({});

    this.registerTool(
      server,
      'getDepartments',
      {
        title: 'Список подразделений',
        description: 'Возвращает список всех подразделений (отделов).',
        inputSchema: departmentsSchema,
      },
      async () => {
        try {
          const departments = await this.departmentService.findAll();
          const list = (departments as DepartmentEntity[]).map((d) => ({
            id: d.id,
            title: d.title,
            address: d.address,
            telephone: d.telephone,
            email: d.email,
          }));
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(list, null, 2) },
            ],
          };
        } catch (err: any) {
          this.logger.error(`getDepartments: ${err?.message}`);
          return {
            content: [{ type: 'text' as const, text: `Error: ${err?.message}` }],
            isError: true,
          };
        }
      }
    );

    // --- 4. Клиенты по менеджеру с названиями компаний ---
    const clientsByManagerSchema = z.object({
      managerId: z.number().describe('ID менеджера (ответственного)'),
    });

    this.registerTool(
      server,
      'getClientsByManager',
      {
        title: 'Клиенты по менеджеру с названиями компаний',
        description:
          'Возвращает список клиентов по ID менеджера (ответственного) с названиями компаний.',
        inputSchema: clientsByManagerSchema,
      },
      async (args: z.infer<typeof clientsByManagerSchema>) => {
        try {
          const clients = await this.clientRepository.filter({
            responsibleIds: [args.managerId],
          });
          await this.em.populate(clients, ['company']);
          const list = (clients as ClientEntity[]).map((c) => ({
            id: c.id,
            companyId: c.company?.id,
            companyName: c.company?.name,
            departmentId: c.department?.id,
            responsibleId: c.responsible?.id,
          }));
          return {
            content: [
              { type: 'text' as const, text: JSON.stringify(list, null, 2) },
            ],
          };
        } catch (err: any) {
          this.logger.error(`getClientsByManager: ${err?.message}`);
          return {
            content: [{ type: 'text' as const, text: `Error: ${err?.message}` }],
            isError: true,
          };
        }
      }
    );
  }

  private registerTool<T extends z.ZodTypeAny>(
    server: McpServer,
    name: string,
    options: { title: string; description: string; inputSchema: T },
    handler: (args: z.infer<T>) => Promise<{
      content: Array<{ type: 'text'; text: string }>;
      isError?: boolean;
    }>
  ) {
    if ((server as any).registerTool) {
      (server as any).registerTool(name, options, handler);
    } else {
      (server as any).tool(name, options.inputSchema, handler);
    }
  }
}
