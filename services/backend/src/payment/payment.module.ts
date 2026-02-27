import { Module, Global } from '@nestjs/common';
import { WechatPayService } from './wechat-pay.service';
import { AlipayService } from './alipay.service';

@Global()
@Module({
  providers: [WechatPayService, AlipayService],
  exports: [WechatPayService, AlipayService],
})
export class PaymentModule {}
