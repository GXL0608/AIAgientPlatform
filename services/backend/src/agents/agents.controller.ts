import { Controller, Get, Post, Put, Delete, Param, Query, Body, UseGuards } from '@nestjs/common';
import { AgentsService } from './agents.service';
import { JwtGuard } from '../auth/jwt.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/user.decorator';

@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Get()
  findAll(@Query('stage') stage?: string, @Query('subject') subject?: string) {
    return { code: 0, message: 'ok', data: this.agentsService.findAll(stage, subject) };
  }

  @Get('admin')
  @UseGuards(AdminGuard)
  findAllAdmin() {
    return { code: 0, message: 'ok', data: this.agentsService.findAllAdmin() };
  }

  @Get('subscribed')
  @UseGuards(JwtGuard)
  getSubscribed(@CurrentUser('sub') userId: string) {
    return { code: 0, message: 'ok', data: this.agentsService.getSubscribed(userId) };
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const agent = this.agentsService.findById(id);
    if (!agent) return { code: 404, message: 'Agent not found', data: null };
    return { code: 0, message: 'ok', data: agent };
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@Body() body: Record<string, unknown>) {
    const agent = this.agentsService.create(body);
    return { code: 0, message: '创建成功', data: agent };
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    const agent = this.agentsService.update(id, body);
    if (!agent) return { code: 404, message: 'Agent not found', data: null };
    return { code: 0, message: '更新成功', data: agent };
  }

  @Post(':id/publish')
  @UseGuards(AdminGuard)
  publish(@Param('id') id: string) {
    const ok = this.agentsService.publish(id);
    if (!ok) return { code: 404, message: 'Agent not found', data: null };
    return { code: 0, message: '已发布', data: null };
  }

  @Post(':id/unpublish')
  @UseGuards(AdminGuard)
  unpublish(@Param('id') id: string) {
    const ok = this.agentsService.unpublish(id);
    if (!ok) return { code: 404, message: 'Agent not found', data: null };
    return { code: 0, message: '已下线', data: null };
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  remove(@Param('id') id: string) {
    const ok = this.agentsService.delete(id);
    if (!ok) return { code: 404, message: 'Agent not found', data: null };
    return { code: 0, message: '已删除', data: null };
  }

  @Post(':id/subscribe')
  @UseGuards(JwtGuard)
  subscribe(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    const ok = this.agentsService.subscribe(userId, id);
    if (!ok) return { code: 400, message: '订阅失败', data: null };
    return { code: 0, message: '已订阅', data: null };
  }

  @Delete(':id/subscribe')
  @UseGuards(JwtGuard)
  unsubscribe(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    this.agentsService.unsubscribe(userId, id);
    return { code: 0, message: '已取消订阅', data: null };
  }
}
