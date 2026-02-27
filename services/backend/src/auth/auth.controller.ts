import { Controller, Post, Body, Get, Put, Delete, Param, Query, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { WechatService } from '../wechat/wechat.service';
import { JwtGuard } from './jwt.guard';
import { AdminGuard } from './admin.guard';
import { CurrentUser } from './user.decorator';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly wechatService: WechatService,
  ) {}

  @Post('send-code')
  async sendCode(@Body() body: { phone: string }) {
    try {
      await this.authService.sendCode(body.phone);
      return { code: 0, message: '验证码已发送', data: null };
    } catch (err: any) {
      return { code: 500, message: err.message || '验证码发送失败', data: null };
    }
  }

  @Post('login')
  async login(@Body() body: { phone: string; code: string }) {
    try {
      const result = await this.authService.login(body.phone, body.code);
      return { code: 0, message: 'ok', data: result };
    } catch (err: any) {
      return { code: 401, message: err.message || '登录失败', data: null };
    }
  }

  @Post('login-password')
  async loginByPassword(@Body() body: { username: string; password: string }) {
    try {
      const result = await this.authService.loginByPassword(body.username, body.password);
      return { code: 0, message: 'ok', data: result };
    } catch (err: any) {
      return { code: 401, message: err.message || '登录失败', data: null };
    }
  }

  @Post('register')
  async register(@Body() body: { phone: string; code: string; nickname?: string }) {
    try {
      const result = await this.authService.register(body.phone, body.code, body.nickname);
      return { code: 0, message: 'ok', data: result };
    } catch (err: any) {
      return { code: 400, message: err.message || '注册失败', data: null };
    }
  }

  @Post('register-password')
  async registerByPassword(@Body() body: { username: string; password: string; nickname?: string }) {
    try {
      const result = await this.authService.registerByPassword(body.username, body.password, body.nickname);
      return { code: 0, message: 'ok', data: result };
    } catch (err: any) {
      return { code: 400, message: err.message || '注册失败', data: null };
    }
  }

  @Post('wechat-login')
  async wechatLogin(@Body() body: { wxCode: string }) {
    try {
      const result = await this.authService.wechatLogin(body.wxCode);
      return { code: 0, message: 'ok', data: result };
    } catch (err: any) {
      return { code: 500, message: err.message || '微信登录失败', data: null };
    }
  }

  @Get('wechat-auth-url')
  getWechatAuthUrl(@Query('redirectUri') redirectUri: string) {
    if (!this.wechatService.isConfigured()) {
      return { code: 501, message: '微信登录未配置', data: null };
    }
    const url = this.wechatService.getAuthUrl(redirectUri || 'http://localhost:3000/auth/wechat/callback');
    return { code: 0, message: 'ok', data: { url } };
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

  // ============ 管理员用户管理 ============

  @Get('users')
  @UseGuards(AdminGuard)
  getUsers(@Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('keyword') keyword?: string) {
    const data = this.authService.getUsers(Number(page) || 1, Number(pageSize) || 20, keyword);
    return { code: 0, message: 'ok', data };
  }

  @Get('users/:id/stats')
  @UseGuards(AdminGuard)
  getUserStats(@Param('id') id: string) {
    return { code: 0, message: 'ok', data: this.authService.getUserStats(id) };
  }

  @Put('users/:id/role')
  @UseGuards(AdminGuard)
  updateUserRole(@Param('id') id: string, @Body('role') role: string) {
    const data = this.authService.toggleUserStatus(id, role);
    return { code: 0, message: '已更新', data };
  }

  @Delete('users/:id')
  @UseGuards(AdminGuard)
  deleteUser(@Param('id') id: string) {
    const ok = this.authService.deleteUser(id);
    if (!ok) return { code: 404, message: '用户不存在', data: null };
    return { code: 0, message: '已删除', data: null };
  }
}
