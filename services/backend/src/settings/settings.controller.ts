import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser } from '../auth/user.decorator';

@Controller('settings')
@UseGuards(JwtGuard)
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  getSettings(@CurrentUser('sub') userId: string) {
    const data = this.settingsService.getSettings(userId);
    return { code: 0, message: 'ok', data };
  }

  @Put()
  updateSettings(
    @CurrentUser('sub') userId: string,
    @Body() body: Record<string, unknown>,
  ) {
    const data = this.settingsService.updateSettings(userId, body);
    return { code: 0, message: '设置已更新', data };
  }
}
