import type { Deliver } from './mail.js';
import { connect } from '@rkr/database';
import { Injectable } from '@nestjs/common';
@Injectable()
export class Database {
    send?: Deliver;
    readonly client = process.env.DATABASE_URL ? connect(process.env.DATABASE_URL) : undefined;
    async onApplicationShutdown() {
        await this.client?.pool.end();
    }
}
