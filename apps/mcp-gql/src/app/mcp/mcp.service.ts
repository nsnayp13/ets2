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

    // Connect transport
    // Using any cast to bypass potential type mismatch with JSONRPCMessage import location
    server.connect(transport as any);
    
    // Register tools
    this.registerTools(server, authToken);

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
    // Define schema explicitly to avoid TS complexity issues
    const filterSchema = {
      filter: z.object({
        period: z.array(z.string()).optional(),
        groupBy: z.array(z.string()).optional(),
      }).optional()
    };

    server.tool(
      'getRealizationSummary',
      filterSchema,
      async (args) => {
        const { filter } = args;
        try {
          const graphqlUrl = process.env.MCP_GRAPHQL_URL || 'http://localhost:3000/api/graphql';
          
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
              }
            }
          `;

          const response = await axios.post(
            graphqlUrl,
            {
              query,
              variables: {
                filter: filter || {},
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
      }
    );
  }
}
