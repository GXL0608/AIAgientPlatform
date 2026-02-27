import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { SystemConfigService } from './system-config.service';
import { AdminGuard } from '../auth/admin.guard';

@Controller('system-config')
export class SystemConfigController {
  constructor(private readonly configService: SystemConfigService) {}

  /** 公开接口：前端获取所有选项配置 */
  @Get()
  getAll() {
    return { code: 0, message: 'ok', data: this.configService.getAll() };
  }

  /** 公开接口：获取单个配置 */
  @Get(':key')
  getOne(@Param('key') key: string) {
    const data = this.configService.get(key);
    if (data === null) return { code: 404, message: 'Config not found', data: null };
    return { code: 0, message: 'ok', data };
  }

  /** 管理员接口：更新单个配置 */
  @Put(':key')
  @UseGuards(AdminGuard)
  update(@Param('key') key: string, @Body('value') value: any) {
    const data = this.configService.set(key, value);
    return { code: 0, message: '配置已更新', data };
  }

  /** 管理员接口：批量更新配置 */
  @Put()
  @UseGuards(AdminGuard)
  updateMany(@Body() body: Record<string, any>) {
    const data = this.configService.setMany(body);
    return { code: 0, message: '配置已更新', data };
  }
}
