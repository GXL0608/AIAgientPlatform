import { Controller, Get, Post, Put, Param, Body, Query, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { AdminGuard } from '../auth/admin.guard';
import { CurrentUser } from '../auth/user.decorator';
import { SubscriptionService } from './subscription.service';

@Controller()
export class SubscriptionController {
  constructor(private readonly svc: SubscriptionService) {}

  // ============ 智能体定价 ============

  @Get('agents/:id/pricing')
  getAgentPricing(@Param('id') id: string) {
    const data = this.svc.getAgentPricing(id);
    return { code: 0, message: 'ok', data };
  }

  @Put('agents/:id/pricing')
  @UseGuards(AdminGuard)
  updateAgentPricing(@Param('id') id: string, @Body() body: any) {
    this.svc.updateAgentPricing(id, body);
    return { code: 0, message: 'ok', data: null };
  }

  // ============ 组合包 ============

  @Get('bundles')
  getBundles() {
    return { code: 0, message: 'ok', data: this.svc.getBundles() };
  }

  // ============ 订阅管理 ============

  @Get('subscription/my')
  @UseGuards(JwtGuard)
  getMySubscriptions(@CurrentUser('sub') userId: string) {
    return { code: 0, message: 'ok', data: this.svc.getUserSubscriptions(userId) };
  }

  @Get('subscription/check/:agentId')
  @UseGuards(JwtGuard)
  checkAccess(@CurrentUser('sub') userId: string, @Param('agentId') agentId: string) {
    return { code: 0, message: 'ok', data: this.svc.canUseAgent(userId, agentId) };
  }

  @Post('subscription/subscribe')
  @UseGuards(JwtGuard)
  subscribe(
    @CurrentUser('sub') userId: string,
    @Body() body: { agentId: string; billingCycle: string },
  ) {
    const data = this.svc.subscribe(userId, body.agentId, body.billingCycle);
    return { code: 0, message: 'ok', data };
  }

  @Post('subscription/subscribe-bundle')
  @UseGuards(JwtGuard)
  subscribeBundle(
    @CurrentUser('sub') userId: string,
    @Body() body: { bundleId: string; billingCycle: string },
  ) {
    const data = this.svc.subscribeBundle(userId, body.bundleId, body.billingCycle);
    return { code: 0, message: 'ok', data };
  }

  @Post('subscription/trial')
  @UseGuards(JwtGuard)
  startTrial(
    @CurrentUser('sub') userId: string,
    @Body() body: { agentId: string },
  ) {
    const data = this.svc.startTrial(userId, body.agentId);
    return { code: 0, message: 'ok', data };
  }

  @Post('subscription/cancel/:id')
  @UseGuards(JwtGuard)
  cancelAutoRenew(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    this.svc.cancelAutoRenew(userId, id);
    return { code: 0, message: 'ok', data: null };
  }

  @Post('subscription/unsubscribe/:id')
  @UseGuards(JwtGuard)
  cancelSubscription(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    this.svc.cancelSubscription(userId, id);
    return { code: 0, message: 'ok', data: null };
  }

  // ============ 支付 ============

  @Post('payment/create')
  @UseGuards(JwtGuard)
  createPaymentOrder(
    @CurrentUser('sub') userId: string,
    @Body() body: {
      orderType: 'agent' | 'bundle'; referenceId: string;
      billingCycle: string; amount: number; originalAmount: number; paymentMethod: string;
    },
  ) {
    const data = this.svc.createPaymentOrder({ userId, ...body });
    return { code: 0, message: 'ok', data };
  }

  @Post('payment/complete/:orderId')
  @UseGuards(JwtGuard)
  completePayment(@Param('orderId') orderId: string) {
    const data = this.svc.completePayment(orderId);
    return { code: 0, message: 'ok', data };
  }

  @Get('payment/orders')
  @UseGuards(JwtGuard)
  getMyOrders(
    @CurrentUser('sub') userId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const data = this.svc.getUserOrders(userId, Number(page) || 1, Number(pageSize) || 20);
    return { code: 0, message: 'ok', data };
  }

  // ============ 用量 ============

  @Get('usage/today/:agentId')
  @UseGuards(JwtGuard)
  getTodayUsage(@CurrentUser('sub') userId: string, @Param('agentId') agentId: string) {
    const used = this.svc.getTodayUsage(userId, agentId);
    const pricing = this.svc.getAgentPricing(agentId);
    return {
      code: 0, message: 'ok',
      data: { used, quota: pricing?.dailyFreeQuota || 0, remaining: Math.max(0, (pricing?.dailyFreeQuota || 0) - used) },
    };
  }
}
