import { Controller, Post, Body, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { AgentsService } from '../agents/agents.service';
import { LlmService, ChatMessage } from '../llm/llm.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { JwtGuard } from '../auth/jwt.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/user.decorator';

@Controller('chat')
@UseGuards(JwtGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly agentsService: AgentsService,
    private readonly llmService: LlmService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  @Get('conversations')
  getConversations(@CurrentUser('sub') userId: string) {
    return { code: 0, message: 'ok', data: this.chatService.getConversations(userId) };
  }

  @Post('conversations/clear')
  clearConversations(@CurrentUser('sub') userId: string) {
    this.chatService.clearConversations(userId);
    return { code: 0, message: '对话记录已清除', data: null };
  }

  @Post('conversations')
  createConversation(
    @CurrentUser('sub') userId: string,
    @Body() body: { agentId: string; title?: string },
  ) {
    const conv = this.chatService.createConversation(userId, body.agentId, body.title);
    return { code: 0, message: 'ok', data: conv };
  }

  @Get('conversations/active/:agentId')
  findActiveConversation(
    @CurrentUser('sub') userId: string,
    @Param('agentId') agentId: string,
  ) {
    const conv = this.chatService.findActiveConversation(userId, agentId);
    return { code: 0, message: 'ok', data: conv };
  }

  @Get('conversations/:id/detail')
  getConversation(
    @CurrentUser('sub') userId: string,
    @Param('id') convId: string,
  ) {
    const conv = this.chatService.getConversationById(convId, userId);
    if (!conv) return { code: 404, message: '对话不存在', data: null };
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

    const subscribed = this.agentsService.isSubscribed(userId, body.agentId);
    if (!subscribed) { res.status(403).json({ code: 403, message: '请先订阅该智能体' }); return; }

    // 用量限制检查
    const access = this.subscriptionService.canUseAgent(userId, body.agentId);
    if (!access.allowed) {
      res.status(403).json({ code: 403, message: access.reason === 'quota_exceeded' ? '今日免费额度已用完，请订阅后继续使用' : '无法使用该智能体' });
      return;
    }

    // 记录用量
    this.subscriptionService.incrementUsage(userId, body.agentId);

    // 保存用户消息
    this.chatService.addMessage(body.conversationId, 'user', body.content);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      // 构建消息上下文
      const messages: ChatMessage[] = [];

      // system prompt
      if (agent.systemPrompt) {
        messages.push({ role: 'system', content: agent.systemPrompt });
      } else {
        messages.push({
          role: 'system',
          content: `你是${agent.name}，一位专业的AI教师。${agent.teachingStyle ? '教学风格：' + agent.teachingStyle : ''}请用友好、专业的方式回答学生的问题。`,
        });
      }

      // 加载历史消息作为上下文（使用 Agent 配置的上下文窗口）
      const maxHistory = agent.maxHistory || 20;
      const history = this.chatService.getMessages(body.conversationId, userId) || [];
      const recentHistory = history.slice(-maxHistory);
      for (const msg of recentHistory) {
        if (msg.role === 'user' || msg.role === 'assistant') {
          messages.push({ role: msg.role, content: msg.content });
        }
      }

      // 流式调用 LLM，传入 Agent 配置的模型和参数
      const modelKey = agent.modelRouting?.dialogue || 'default';
      let fullContent = '';
      for await (const chunk of this.llmService.streamChat(messages, {
        model: modelKey,
        temperature: agent.temperature,
        maxTokens: agent.maxTokens,
      })) {
        fullContent += chunk;
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      }

      // 保存 AI 回复
      this.chatService.addMessage(body.conversationId, 'assistant', fullContent);

      res.write('data: [DONE]\n\n');
      res.end();
    } catch (err) {
      console.error('LLM stream error:', err);
      const errorMsg = '抱歉，AI 服务暂时不可用，请稍后重试。';
      res.write(`data: ${JSON.stringify({ content: errorMsg })}\n\n`);
      this.chatService.addMessage(body.conversationId, 'assistant', errorMsg);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }

  // ---- 管理员接口 ----

  @Get('admin/conversations')
  @UseGuards(AdminGuard)
  getConversationsAdmin(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('agentId') agentId?: string,
    @Query('userId') userId?: string,
    @Query('keyword') keyword?: string,
  ) {
    const data = this.chatService.getConversationsAdmin({
      page: page ? Number(page) : 1,
      pageSize: pageSize ? Number(pageSize) : 20,
      agentId, userId, keyword,
    });
    return { code: 0, message: 'ok', data };
  }

  @Get('admin/conversations/:id/messages')
  @UseGuards(AdminGuard)
  getMessagesAdmin(@Param('id') convId: string) {
    const data = this.chatService.getMessagesAdmin(convId);
    return { code: 0, message: 'ok', data };
  }

  @Get('admin/stats')
  @UseGuards(AdminGuard)
  getUsageStats() {
    const data = this.chatService.getUsageStats();
    return { code: 0, message: 'ok', data };
  }
}
