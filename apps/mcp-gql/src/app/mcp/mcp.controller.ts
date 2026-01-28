import { Controller, Post, Body, Req, Sse, MessageEvent, Query } from '@nestjs/common';
import { Request } from 'express';
import { Observable } from 'rxjs';
import { McpService } from './mcp.service';

@Controller('mcp')
export class McpController {
  constructor(private readonly mcpService: McpService) {}

  @Sse('sse')
  sse(@Req() req: Request): Observable<MessageEvent> {
    return this.mcpService.handleSseConnection(req);
  }

  @Post('message')
  async handleMessage(@Body() body: any, @Query('sessionId') sessionId: string) {
    return this.mcpService.handleMessage(sessionId, body);
  }
}
