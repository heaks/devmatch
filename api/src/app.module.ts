import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { MatchesModule } from './matches/matches.module.js';

@Module({
  imports: [ProfilesModule, MatchesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
