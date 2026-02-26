import { Controller, Get, Param, Query } from '@nestjs/common';
import { AgentsService } from './agents.service';

@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Get()
  findAll(@Query('stage') stage?: string, @Query('subject') subject?: string) {
    return {
      code: 0,
      message: 'ok',
      data: this.agentsService.findAll(stage, subject),
    };
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const agent = this.agentsService.findById(id);
    if (!agent) {
      return { code: 404, message: 'Agent not found', data: null };
    }
    return { code: 0, message: 'ok', data: agent };
  }
}
