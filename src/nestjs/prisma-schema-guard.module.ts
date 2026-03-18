import { Module, DynamicModule } from '@nestjs/common';
import { PrismaSchemaGuardService, PRISMA_SCHEMA_GUARD_OPTIONS } from './prisma-schema-guard.service.js';
import type { PrismaSchemaGuardOptions } from './prisma-schema-guard.options.js';

@Module({})
export class PrismaSchemaGuardModule {
  static forRoot(options: PrismaSchemaGuardOptions = {}): DynamicModule {
    return {
      module: PrismaSchemaGuardModule,
      providers: [
        { provide: PRISMA_SCHEMA_GUARD_OPTIONS, useValue: options },
        PrismaSchemaGuardService,
      ],
      exports: [PrismaSchemaGuardService],
    };
  }
}
