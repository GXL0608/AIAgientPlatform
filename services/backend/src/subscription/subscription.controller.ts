import { Controller, Get, Post, Body, Headers } from '@nestjs/common';

@Controller('subscription')
export class SubscriptionController {
  @Get('plans')
  async getPlans() {
    return {
      code: 0,
      message: 'ok',
      data: [
        { id: 'free', name: '免费版', price: 0, period: null, features: ['每科每日5次对话', '部分题库'], maxAgents: 1 },
        { id: 'zhongkao', name: '中考冲刺包', price: 49, period: 'monthly', features: ['初中全科AI老师', '中考真题库', '无限对话', '错题本'], maxAgents: -1 },
        { id: 'gaokao', name: '高考冲刺包', price: 69, period: 'monthly', features: ['高中全科AI老师', '高考真题库', '无限对话', '错题本', '作文批改'], maxAgents: -1 },
        { id: 'single', name: '单科包', price: 19, period: 'monthly', features: ['单一学科全学段', '对应题库', '无限对话'], maxAgents: -1 },
        { id: 'abroad', name: '留学英语包', price: 99, period: 'monthly', features: ['托福/雅思AI老师', '全套题库', '口语模拟', '作文批改'], maxAgents: -1 },
        { id: 'vip', name: '全科VIP', price: 129, period: 'monthly', features: ['所有学段所有学科', '优先响应', '高级模型', '全部功能'], maxAgents: -1 },
      ],
    };
  }

  @Get('current')
  async getCurrentSubscription(@Headers('authorization') auth: string) {
    return {
      code: 0,
      message: 'ok',
      data: {
        plan: 'free',
        expireAt: null,
        autoRenew: false,
        usageToday: { dialogues: 2, maxDialogues: 5 },
      },
    };
  }

  @Post('subscribe')
  async subscribe(@Body() body: { planId: string; paymentMethod: string }) {
    return {
      code: 0,
      message: '订阅成功',
      data: {
        orderId: 'order_' + Date.now(),
        plan: body.planId,
        paymentUrl: 'https://pay.mock.com/order_' + Date.now(),
      },
    };
  }

  @Post('cancel')
  async cancel(@Headers('authorization') auth: string) {
    return { code: 0, message: '已取消自动续费', data: null };
  }
}
