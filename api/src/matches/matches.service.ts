import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { UUID } from 'node:crypto';
import { ProfilesService } from '../profiles/profiles.service.js';
import type { CreateMatchDto } from './dto/create-match.dto.js';

type Match = {
  id: UUID;
  profileIds: [UUID, UUID];
  createdAt: Date;
};

@Injectable()
export class MatchesService {
  private matches: Match[] = [];

  // Injected from ProfilesModule (it exports ProfilesService)
  constructor(private profilesService: ProfilesService) {}

  findAll(profileId?: UUID) {
    if (!profileId) {
      return this.matches;
    }
    return this.matches.filter((match) => match.profileIds.includes(profileId));
  }

  findOne(id: UUID) {
    const match = this.matches.find((match) => match.id === id);

    if (!match) {
      throw new NotFoundException(`Match with ID ${id} not found.`);
    }

    return match;
  }

  create({ profileId, targetProfileId }: CreateMatchDto) {
    if (profileId === targetProfileId) {
      throw new BadRequestException('Profile cannot match with itself.');
    }

    // Throws 404 if a profile does not exist
    this.profilesService.findOne(profileId);
    this.profilesService.findOne(targetProfileId);

    const alreadyMatched = this.matches.some(
      (match) =>
        match.profileIds.includes(profileId) &&
        match.profileIds.includes(targetProfileId),
    );

    if (alreadyMatched) {
      throw new ConflictException('These profiles are already matched.');
    }

    const createdMatch: Match = {
      id: randomUUID(),
      profileIds: [profileId, targetProfileId],
      createdAt: new Date(),
    };
    this.matches.push(createdMatch);
    return createdMatch;
  }

  remove(id: UUID) {
    const index = this.matches.findIndex((match) => match.id === id);

    if (index === -1) {
      throw new NotFoundException(`Match with ID ${id} not found.`);
    }

    this.matches.splice(index, 1);
  }
}
