import { IsUUID } from 'class-validator';
import type { UUID } from 'node:crypto';

export class CreateMatchDto {
  @IsUUID()
  profileId: UUID;

  @IsUUID()
  targetProfileId: UUID;
}
