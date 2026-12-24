import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

const POSTGRES_URL = /^postgres(ql)?:\/\/.+/;

class EnvironmentVariables {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3001;

  @Matches(POSTGRES_URL, {
    message: 'DATABASE_URL must be a postgres:// connection string',
  })
  DATABASE_URL: string;

  // Used by e2e tests (Phase 5)
  @IsOptional()
  @Matches(POSTGRES_URL, {
    message: 'DATABASE_URL_TEST must be a postgres:// connection string',
  })
  DATABASE_URL_TEST?: string;
}

// Passed to ConfigModule.forRoot({ validate }): runs once at startup,
// so a missing or malformed variable stops the app with a clear message.
export function validateEnv(config: Record<string, unknown>) {
  const env = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(env);

  if (errors.length > 0) {
    const details = errors
      .flatMap((error) => Object.values(error.constraints ?? {}))
      .join('\n  - ');
    throw new Error(`Invalid environment variables:\n  - ${details}`);
  }

  return env;
}
