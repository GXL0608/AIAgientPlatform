import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { AgentsModule } from '../agents/agents.module';
import { AuthModule } from '../auth/auth.module';
import { SubscriptionModule } from '../subscription/subscription.module';

@Module({
  imports: [AgentsModule, AuthModule, SubscriptionModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
