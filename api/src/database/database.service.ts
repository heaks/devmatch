import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
} from '@nestjs/common';
import { Pool } from 'pg';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { PG_POOL } from './database.constants.js';

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {
    // An idle client can error out (e.g. Postgres restarted). Without a
    // listener, pg emits an unhandled 'error' event and the process crashes.
    this.pool.on('error', (error) => {
      this.logger.error(`Idle database client error: ${error.message}`);
    });
  }

  /**
   * Runs one statement on any free connection from the pool.
   * Always pass values via `params` ($1, $2, ...), never by concatenating them into `text`.
   */
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  /**
   * Runs `fn` inside BEGIN/COMMIT on a single dedicated connection.
   * Every query in `fn` must use the `client` it receives: queries sent through
   * `this.query()` would run on another connection, outside the transaction.
   * If `fn` throws, the transaction is rolled back and the error rethrown.
   */
  async transaction<R>(fn: (client: PoolClient) => Promise<R>): Promise<R> {
    const client = await this.pool.connect();
    let releaseError: Error | undefined;

    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        // The connection is in an unknown state: tell the pool to destroy it
        releaseError = rollbackError as Error;
      }
      throw error;
    } finally {
      client.release(releaseError);
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
