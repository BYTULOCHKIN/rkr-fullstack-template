import { createServer } from 'node:net';
import { it, vi, expect } from 'vitest';
import { createMailer } from '../../src/mail.js';
it('delivers both email formats over local SMTP', async () => {
    let message = '';
    const server = createServer((socket) => {
        socket.setEncoding('utf8');
        socket.write('220 localhost ready\r\n');
        let pending = '',
            data = false;
        socket.on('data', (chunk) => {
            pending += chunk;
            while (pending.includes('\r\n')) {
                const end = pending.indexOf('\r\n');
                const line = pending.slice(0, end);
                pending = pending.slice(end + 2);
                if (data && line !== '.') {
                    message += line + '\n';
                    continue;
                }
                if (line === 'DATA') {
                    data = true;
                    socket.write('354 Continue\r\n');
                    continue;
                }
                if (line === 'QUIT') {
                    socket.end('221 Closing\r\n');
                    return;
                }
                data = false;
                socket.write('250 OK\r\n');
            }
        });
    });
    await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
    try {
        const addr = server.address();
        if (!addr || typeof addr === 'string') throw Error('Missing SMTP address');
        vi.stubEnv('SMTP_URL', 'smtp://127.0.0.1:' + addr.port);
        vi.stubEnv('MAIL_FROM', 'mail@example.test');
        vi.stubEnv('MAIL_PROVIDER', 'smtp');
        await createMailer(process.env)('member@example.test', 'Verify your email', 'https://example.test/verify');
        expect(message).toContain('Subject: Verify your email');
        expect(message).toContain('text/html');
        expect(message).toContain('text/plain');
        expect(message).toContain('https://example.test/verify');
    } finally {
        vi.unstubAllEnvs();
        server.close();
    }
});
