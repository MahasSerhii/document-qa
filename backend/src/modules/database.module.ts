import { Global, Module } from '@nestjs/common'

import { PgService } from '../services/pg.service'

@Global()
@Module({ providers: [PgService], exports: [PgService] })
export class DatabaseModule {}
