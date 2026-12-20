import nodemailer from 'nodemailer';
import { renderMail, type Subject } from './mail-template.js';

export type Deliver = (to: string, subject: Subject, url?: string, team?: string) => Promise<void>;

export function mailSettings(env: NodeJS.ProcessEnv) {
    const provider = env.MAIL_PROVIDER || 'smtp';
    const from = env.MAIL_FROM?.trim();
    if ((env.NODE_ENV === 'production' || provider === 'resend') && !from)
        throw Error('Set MAIL_FROM for the sending domain');
    const sender = from || 'RKR Studio <hello@example.test>';
    const brand = env.MAIL_BRAND?.trim() || sender.match(/^([^<]+)</)?.[1].trim() || 'RKR Studio';
    if (provider === 'resend') {
        const pass = env.RESEND_API_KEY?.trim();
        if (!pass) throw Error('Set RESEND_API_KEY for Resend');
        return {
            from: sender,
            brand,
            transport: { host: 'smtp.resend.com', port: 465, secure: true, auth: { user: 'resend', pass } },
        };
    }
    if (provider !== 'smtp') throw Error('MAIL_PROVIDER must be smtp or resend');
    if (!env.SMTP_URL && env.NODE_ENV === 'production') throw Error('Set SMTP_URL for SMTP delivery');
    const transport = env.SMTP_URL || 'smtp://127.0.0.1:1025';
    if (!/^smtps?:\/\//.test(transport)) throw Error('SMTP_URL must start with smtp:// or smtps://');
    return { from: sender, brand, transport };
}

export function createMailer(env: NodeJS.ProcessEnv): Deliver {
    const { from, brand, transport } = mailSettings(env);
    const smtp = nodemailer.createTransport(transport);
    return async (to, subject, url, team) => {
        const content = await renderMail(brand, subject, url, team);
        await smtp.sendMail({ from, to, subject, ...content });
    };
}
