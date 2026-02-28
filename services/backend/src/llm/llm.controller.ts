import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { LlmService, LlmProvider } from './llm.service';
import { AdminGuard } from '../auth/admin.guard';

@Controller('llm')
export class LlmController {
  constructor(private readonly llmService: LlmService) {}

  /** 公开接口：获取可用模型列表（供智能体配置下拉使用） */
  @Get('models')
  getModels() {
    return { code: 0, message: 'ok', data: this.llmService.getAvailableModels() };
  }

  /** 管理员接口：获取所有提供商配置 */
  @Get('providers')
  @UseGuards(AdminGuard)
  getProviders() {
    return { code: 0, message: 'ok', data: this.llmService.getProviders() };
  }

  /** 管理员接口：保存提供商配置 */
  @Put('providers')
  @UseGuards(AdminGuard)
  saveProviders(@Body('providers') providers: LlmProvider[]) {
    const data = this.llmService.saveProviders(providers);
    return { code: 0, message: '模型提供商配置已更新', data };
  }
}
