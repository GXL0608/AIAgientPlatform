import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { AgentsModule } from './agents/agents.module';
import { ChatModule } from './chat/chat.module';
import { SettingsModule } from './settings/settings.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { LlmModule } from './llm/llm.module';
import { WechatModule } from './wechat/wechat.module';
import { PaymentModule } from './payment/payment.module';
import { SmsModule } from './sms/sms.module';
import { SystemConfigModule } from './system-config/system-config.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    LlmModule,
    WechatModule,
    PaymentModule,
    SmsModule,
    AuthModule,
    AgentsModule,
    ChatModule,
    SettingsModule,
    SubscriptionModule,
    SystemConfigModule,
  ],
})
export class AppModule {}
