import type { Pool, PoolClient } from 'pg';
import { DatabaseService } from './database.service.js';

function setup() {
  const client = {
    query: vi.fn().mockResolvedValue({ rows: [] }),
    release: vi.fn(),
  };
  const pool = {
    on: vi.fn(),
    connect: vi.fn().mockResolvedValue(client),
    query: vi.fn(),
    end: vi.fn(),
  };
  const service = new DatabaseService(pool as unknown as Pool);
  const statements = () => client.query.mock.calls.map(([sql]) => sql);
  return { client, pool, service, statements };
}

describe('DatabaseService.transaction', () => {
  it('commits and returns the callback result', async () => {
    const { client, service, statements } = setup();

    const result = await service.transaction(async (tx: PoolClient) => {
      await tx.query('INSERT 1');
      return 42;
    });

    expect(result).toBe(42);
    expect(statements()).toEqual(['BEGIN', 'INSERT 1', 'COMMIT']);
    expect(client.release).toHaveBeenCalledWith(undefined);
  });

  it('rolls back and rethrows when the callback fails', async () => {
    const { client, service, statements } = setup();
    const failure = new Error('boom');

    await expect(
      service.transaction(async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(statements()).toEqual(['BEGIN', 'ROLLBACK']);
    expect(client.release).toHaveBeenCalledWith(undefined);
  });

  it('destroys the connection when ROLLBACK itself fails', async () => {
    const { client, service } = setup();
    const rollbackError = new Error('connection lost');
    client.query.mockImplementation(async (sql: string) => {
      if (sql === 'ROLLBACK') throw rollbackError;
      return { rows: [] };
    });

    await expect(
      service.transaction(async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(client.release).toHaveBeenCalledWith(rollbackError);
  });
});
