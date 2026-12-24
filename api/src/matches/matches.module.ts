import { Module } from '@nestjs/common';
import { ProfilesModule } from '../profiles/profiles.module.js';
import { MatchesController } from './matches.controller.js';
import { MatchesService } from './matches.service.js';

@Module({
  // Gives access to everything ProfilesModule exports (ProfilesService)
  imports: [ProfilesModule],
  controllers: [MatchesController],
  providers: [MatchesService],
})
export class MatchesModule {}
