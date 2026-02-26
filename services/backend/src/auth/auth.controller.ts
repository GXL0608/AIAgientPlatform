import { Controller, Post, Body, Get } from '@nestjs/common';

@Controller('auth')
export class AuthController {
  @Post('login')
  async login(@Body() body: { phone: string; code: string }) {
    // TODO: 实际验证码校验 + JWT 签发
    return {
      code: 0,
      message: 'ok',
      data: {
        token: 'mock_jwt_token',
        user: {
          id: 'user_1',
          phone: body.phone,
          nickname: '学习者',
          currentStage: 'junior_high',
          targetExam: 'zhongkao',
          createdAt: new Date().toISOString(),
        },
      },
    };
  }

  @Post('send-code')
  async sendCode(@Body() body: { phone: string }) {
    // TODO: 实际短信发送
    return { code: 0, message: '验证码已发送', data: null };
  }
}
