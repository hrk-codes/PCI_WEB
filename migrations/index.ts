import * as migration_20261104_112325_initial from './20261104_112325_initial';
import * as migration_20261230_094430_inquiry_notes from './20261230_094430_inquiry_notes';

export const migrations = [
  {
    up: migration_20261104_112325_initial.up,
    down: migration_20261104_112325_initial.down,
    name: '20261104_112325_initial',
  },
  {
    up: migration_20261230_094430_inquiry_notes.up,
    down: migration_20261230_094430_inquiry_notes.down,
    name: '20261230_094430_inquiry_notes'
  },
];
