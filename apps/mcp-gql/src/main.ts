/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { McpModule } from './app/mcp.module';

async function bootstrap() {
  const app = await NestFactory.create(McpModule);
  
  // Enable CORS for ChatGPT and other clients
  app.enableCors({
      origin: '*', // Be more specific in production
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
      credentials: true,
  });

  app.use('/health', (req, res) => {
		res.json({ status: 'ok', timestamp: new Date().toISOString() });
	});
  
  const port = process.env.MCP_PORT || 3031;
  await app.listen(port);

  Logger.log(
    `🚀 MCP Server is running on: http://localhost:${port}/mcp/sse`
  );
}

bootstrap();
