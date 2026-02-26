import { Controller, Post, Body, Get, Put, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';
import { CurrentUser } from './user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('send-code')
  async sendCode(@Body() body: { phone: string }) {
    return { code: 0, message: '验证码已发送（测试码：123456）', data: null };
  }

  @Post('login')
  async login(@Body() body: { phone: string; code: string }) {
    const result = await this.authService.login(body.phone, body.code);
    return { code: 0, message: 'ok', data: result };
  }

  @Post('login-password')
  async loginByPassword(@Body() body: { username: string; password: string }) {
    const result = await this.authService.loginByPassword(body.username, body.password);
    return { code: 0, message: 'ok', data: result };
  }

  @Post('register')
  async register(@Body() body: { phone: string; code: string; nickname?: string }) {
    const result = await this.authService.register(body.phone, body.code, body.nickname);
    return { code: 0, message: 'ok', data: result };
  }

  @Post('register-password')
  async registerByPassword(@Body() body: { username: string; password: string; nickname?: string }) {
    const result = await this.authService.registerByPassword(body.username, body.password, body.nickname);
    return { code: 0, message: 'ok', data: result };
  }

  @Post('wechat-login')
  async wechatLogin(@Body() body: { wxCode: string }) {
    return { code: 501, message: '微信登录暂未开放', data: null };
  }

  @UseGuards(JwtGuard)
  @Get('profile')
  async getProfile(@CurrentUser('sub') userId: string) {
    const profile = this.authService.getProfile(userId);
    if (!profile) return { code: 404, message: '用户不存在', data: null };
    return { code: 0, message: 'ok', data: profile };
  }

  @UseGuards(JwtGuard)
  @Put('profile')
  async updateProfile(
    @CurrentUser('sub') userId: string,
    @Body() body: { nickname?: string; avatar?: string; currentStage?: string; targetExam?: string },
  ) {
    const profile = this.authService.updateProfile(userId, body);
    return { code: 0, message: '更新成功', data: profile };
  }

  @Post('logout')
  async logout() {
    return { code: 0, message: '已退出登录', data: null };
  }
}
