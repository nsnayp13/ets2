import { Injectable, Logger } from '@nestjs/common';
import { Request } from 'express';
import { Observable, Subject, merge, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { JSONRPCMessage } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import axios from 'axios';

// Custom transport for NestJS SSE
// Removing implements Transport to avoid type conflicts with private properties
class NestSseTransport {
  private messageSubject = new Subject<JSONRPCMessage>();
  public readonly messages$ = this.messageSubject.asObservable();
  
  onclose?: () => void;
  onerror?: (error: Error) => void;
  onmessage?: (message: JSONRPCMessage) => void;

  constructor(public readonly sessionId: string) {}

  async start(): Promise<void> {
    // Ready
  }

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

@Injectable()
export class McpService {
  private readonly logger = new Logger(McpService.name);
  private sessions = new Map<string, McpSession>();

  handleSseConnection(req: Request): Observable<MessageEvent> {
    const sessionId = uuidv4();
    const authToken = req.headers.authorization; // Get token from SSE request

    this.logger.log(`New SSE connection: ${sessionId}`);

    const transport = new NestSseTransport(sessionId);
    const server = new McpServer({
      name: 'ets-mcp-server',
      version: '1.0.0',
    }, {
      capabilities: {
        tools: {},
      },
    });

    this.sessions.set(sessionId, { server, transport, authToken });

    // Register tools BEFORE connecting transport
    this.registerTools(server, 'Bearer n8n=d@enu324d3123123d435t5456123'); // Токен Захардкожен специально

    // Connect transport
    // Using any cast to bypass potential type mismatch with JSONRPCMessage import location
    server.connect(transport as any);
    
    // Create stream for SSE messages
    const mcpStream = transport.messages$.pipe(
      map((message) => ({
        data: message,
        type: 'message',
      } as MessageEvent)),
    );

    // Initial endpoint event
    const endpointEvent = of({
      type: 'endpoint',
      data: `/mcp/message?sessionId=${sessionId}`,
    } as MessageEvent);

    // Clean up on disconnect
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

  private registerTools(server: McpServer, authToken?: string) {
    // Tool: getRealizationSummary
    // Define schema with descriptions for LLM understanding
    const RealizationFilterSchema = z.object({
      filter: z.object({
        period: z.array(z.string())
          .length(2)
          .optional()
          .describe(
            'Массив из двух дат в формате ISO 8601. ВАЖНО: Всегда должны передаваться ДВЕ даты. ' +
            'Если запрашивается один день, первая дата - начало этого дня, вторая - начало следующего дня. ' +
            'Пример: ["2025-01-27T00:00:00.000Z", "2025-01-28T00:00:00.000Z"]'
          ),
        groupBy: z.array(z.string())
          .optional()
          .describe(
            'Группировка результатов. Примеры: ["MONTH", "AUTHOR"] - по автору за месяц, ["DEPARTMENT"] - по отделу. ' +
            'Доступные значения: "DAY", "WEEK", "MONTH", "YEAR", "AUTHOR", "CLIENT", "DEPARTMENT", "SECTION", "BRAND", "PRODUCT", "GROUP".'
          ),
        productIds: z.array(z.union([z.string(), z.number()])).optional(),
        brandIds: z.array(z.number()).optional(),
        groupIds: z.array(z.number()).optional(),
        departmentIds: z.array(z.number()).optional(),
        sectionIds: z.array(z.number()).optional(),
        authorIds: z.array(z.number()).optional(),
        clientIds: z.array(z.number()).optional(),
        onlyWorkDays: z.boolean().optional(),
        excludeContractorIds: z.array(z.number()).optional(),
        excludeCompanyIds: z.array(z.number()).optional(),
      }).optional()
    });

    // Normalize period dates: if one date provided, use today as first, next day as second
    const normalizePeriod = (period?: string[]): [string, string] | undefined => {
      if (!period || period.length === 0) {
        return undefined;
      }
      
      if (period.length === 1) {
        // If only one date provided, use today as first date, next day as second
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nextDay = new Date(today);
        nextDay.setDate(nextDay.getDate() + 1);
        
        return [
          today.toISOString(),
          nextDay.toISOString()
        ];
      }
      
      // If two dates provided, use them as is
      return [period[0], period[1]];
    };

    // Register tool with description for LLM understanding
    const toolDescription = {
      title: 'Сводка по реализациям',
      description: 
        'Получает сводку по реализациям с возможностью фильтрации и группировки. ' +
        'Возвращает: sum (прибыль), margin (маржа), costsum (себестоимость), profit (прибыль). ' +
        '\n\n' +
        'ПЕРИОД (period): Всегда передавайте ДВЕ даты. Если запрашивается один день, ' +
        'первая дата - начало дня, вторая - начало следующего дня. ' +
        'Пример: ["2025-01-27T00:00:00.000Z", "2025-01-28T00:00:00.000Z"]' +
        '\n\n' +
        'ГРУППИРОВКА (groupBy): ' +
        '- По автору за месяц: ["MONTH", "AUTHOR"] ' +
        '- По отделу: ["DEPARTMENT"]',
      inputSchema: RealizationFilterSchema,
    };

    // Try to use registerTool if available, otherwise use tool method
    const toolHandler = async (args: any) => {
        const { filter } = args;
        
        // Normalize period: ensure two dates are always provided
        let normalizedFilter = filter ? { ...filter } : {};
        if (normalizedFilter.period) {
          const normalizedPeriod = normalizePeriod(normalizedFilter.period);
          if (normalizedPeriod) {
            normalizedFilter.period = normalizedPeriod;
          } else {
            delete normalizedFilter.period;
          }
        }
        
        try {
          const graphqlUrl = 'http://ets-back-service:3000/api/graphql';
          
          const query = `
            query Summary($filter: RealizationSummaryFilterInput!) {
              summary(filter: $filter) {
                sum
                margin
                costsum
                profit
                author {
                    id
                    lastName
                    name
                }
                month
              }
            }
          `;

          const response = await axios.post(
            graphqlUrl,
            {
              query,
              variables: {
                filter: normalizedFilter,
              },
            },
            {
              headers: {
                Authorization: authToken, // Pass the user's token
                'Content-Type': 'application/json',
              },
            }
          );

          if (response.data.errors) {
            return {
              content: [{ type: 'text', text: `GraphQL Error: ${JSON.stringify(response.data.errors)}` }],
              isError: true,
            };
          }

          return {
            content: [{ type: 'text', text: JSON.stringify(response.data.data.summary, null, 2) }],
          };
        } catch (error: any) {
            this.logger.error(`Error fetching summary: ${error.message}`);
            return {
                content: [{ type: 'text', text: `Error: ${error.message}` }],
                isError: true,
            };
        }
    };

    // Register tool using available method
    if ((server as any).registerTool) {
      (server as any).registerTool(
        'getRealizationSummary',
        toolDescription,
        toolHandler
      );
    } else {
      // Fallback to tool method (legacy API)
      (server as any).tool(
        'getRealizationSummary',
        RealizationFilterSchema,
        toolHandler
      );
    }
  }
}
