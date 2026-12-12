import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Pool } from 'pg'

@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy {
  readonly pool: Pool

  constructor() {
    const url = process.env.DATABASE_URL
    if (!url || url.trim() === '') {
      throw new Error('DATABASE_URL не задан')
    }
    this.pool = new Pool({ connectionString: url })
    this.pool.on('error', (error) => {
      console.error('Неожиданная ошибка клиента Postgres', error)
    })
  }

  async onModuleInit(): Promise<void> {
    await this.pool.query('SELECT 1')
    await this.applySchema()
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end()
  }

  private async applySchema(): Promise<void> {
    const schemaPath = join(__dirname, 'schema.sql')
    const sql = readFileSync(schemaPath, 'utf8')
    await this.pool.query(sql)
  }
}
