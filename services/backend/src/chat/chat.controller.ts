import { Controller, Post, Body, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { AgentsService } from '../agents/agents.service';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../auth/user.decorator';

@Controller('chat')
@UseGuards(JwtGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly agentsService: AgentsService,
  ) {}

  @Get('conversations')
  getConversations(@CurrentUser('sub') userId: string) {
    return { code: 0, message: 'ok', data: this.chatService.getConversations(userId) };
  }

  @Post('conversations')
  createConversation(
    @CurrentUser('sub') userId: string,
    @Body() body: { agentId: string; title?: string },
  ) {
    const conv = this.chatService.createConversation(userId, body.agentId, body.title);
    return { code: 0, message: 'ok', data: conv };
  }

  @Get('conversations/:id/messages')
  getMessages(
    @CurrentUser('sub') userId: string,
    @Param('id') convId: string,
  ) {
    const messages = this.chatService.getMessages(convId, userId);
    if (messages === null) return { code: 403, message: '无权访问', data: null };
    return { code: 0, message: 'ok', data: messages };
  }

  @Post('stream')
  async stream(
    @CurrentUser('sub') userId: string,
    @Body() body: { conversationId: string; content: string; agentId: string },
    @Res() res: Response,
  ) {
    const agent = this.agentsService.findById(body.agentId);
    if (!agent) { res.status(404).json({ code: 404, message: 'Agent not found' }); return; }

    // 检查订阅
    const subscribed = this.agentsService.isSubscribed(userId, body.agentId);
    if (!subscribed) { res.status(403).json({ code: 403, message: '请先订阅该智能体' }); return; }

    // 保存用户消息
    this.chatService.addMessage(body.conversationId, 'user', body.content);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // TODO: 替换为实际 LLM 调用
    const mockReply = `你好！我是${agent.name}。你问的是："${body.content}"。\n\n这是一个模拟回复，后续会接入真实 LLM。`;
    const chars = mockReply.split('');
    for (let i = 0; i < chars.length; i++) {
      await new Promise((r) => setTimeout(r, 20));
      res.write(`data: ${JSON.stringify({ content: chars[i] })}\n\n`);
    }

    // 保存 AI 回复
    this.chatService.addMessage(body.conversationId, 'assistant', mockReply);

    res.write('data: [DONE]\n\n');
    res.end();
  }
}
