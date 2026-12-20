import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { render } from '@react-email/render';
import { createElement as h } from 'react';
import nodemailer from 'nodemailer';
export type Deliver = (to: string, subject: string, url?: string) => Promise<void>;
export const deliver: Deliver = async (to, subject, url) => {
    if (process.env.NODE_ENV === 'development' && process.env.DEV_MAIL_DIR) {
        const folder = process.env.DEV_MAIL_DIR;
        await mkdir(folder, { recursive: true, mode: 0o700 });
        await writeFile(
            join(folder, Date.now() + '-' + randomUUID() + '.txt'),
            [to, subject, url].filter(Boolean).join('\n'),
            { mode: 0o600 },
        );
        return;
    }
    const smtp = nodemailer.createTransport(process.env.SMTP_URL || 'smtp://127.0.0.1:1025');
    const html = await render(
        h(
            'html',
            { lang: 'en' },
            h(
                'body',
                null,
                h('h1', null, 'RKR Studio'),
                h('p', null, subject),
                url ? h('a', { href: url }, 'Continue') : null,
            ),
        ),
    );
    await smtp.sendMail({
        from: process.env.MAIL_FROM || 'RKR Studio <hello@example.test>',
        to,
        subject,
        html,
        text: [subject, url].filter(Boolean).join('\n'),
    });
};
