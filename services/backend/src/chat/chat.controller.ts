import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { AgentsService } from '../agents/agents.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly agentsService: AgentsService) {}

  /**
   * SSE 流式对话接口
   * POST /api/chat/stream
   */
  @Post('stream')
  async stream(
    @Body() body: { conversationId: string; content: string; agentId: string },
    @Res() res: Response,
  ) {
    const agent = this.agentsService.findById(body.agentId);
    if (!agent) {
      res.status(404).json({ code: 404, message: 'Agent not found' });
      return;
    }

    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // TODO: 替换为实际 LLM 调用
    // 1. 根据 agent.modelRouting 选择模型
    // 2. 组装 prompt = agent.systemPrompt + RAG 教材上下文 + 对话历史
    // 3. 流式调用 LLM API

    const mockReply = `你好！我是${agent.name}。你问的是："${body.content}"。\n\n这是一个模拟回复。在实际部署中，我会根据${agent.stage === 'junior_high' ? '中考' : agent.stage === 'senior_high' ? '高考' : '考试'}大纲和教材内容，为你提供专业的教学辅导。`;

    // 模拟流式输出
    const words = mockReply.split('');
    for (let i = 0; i < words.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      res.write(`data: ${JSON.stringify({ content: words[i] })}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  }
}
