#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/04a38e791c223bb03a8833fdd4f17f7aeb88973483d9c6e8cb6dc0d7b850cea1/contract';
import startContract from '../../snapshots/04a38e791c223bb03a8833fdd4f17f7aeb88973483d9c6e8cb6dc0d7b850cea1/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d85744898a9b94500461fe033699ef686b2b6af45e85b9c01d6587b74ef057a7/contract';
import endContract from '../../snapshots/d85744898a9b94500461fe033699ef686b2b6af45e85b9c01d6587b74ef057a7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'User',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('password', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'User',
        constraint: 'User_email_key',
        columns: ['email'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
