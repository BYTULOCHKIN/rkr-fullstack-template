import { expect, it } from 'vitest';
import { mailSettings } from '../../src/mail.js';
import { renderMail, type Subject } from '../../src/mail-template.js';

it('keeps SMTP local unless delivery is explicitly configured', () => {
    expect(mailSettings({ RESEND_API_KEY: 'unused' }).transport).toBe('smtp://127.0.0.1:1025');
    expect(mailSettings({ SMTP_URL: 'smtps://mail.example.test' }).transport).toBe('smtps://mail.example.test');
    expect(() => mailSettings({ MAIL_PROVIDER: 'invalid' })).toThrow('MAIL_PROVIDER');
    expect(() => mailSettings({ NODE_ENV: 'production', MAIL_FROM: 'mail@example.test' })).toThrow('SMTP_URL');
    expect(() => mailSettings({ NODE_ENV: 'production', SMTP_URL: 'smtp://mail:1025' })).toThrow('MAIL_FROM');
});

it('requires a sender and key for the Resend TLS transport', () => {
    const provider = { MAIL_PROVIDER: 'resend', NODE_ENV: 'production' };
    const sender = { ...provider, MAIL_FROM: 'Example <service@example.test>' };
    expect(() => mailSettings(provider)).toThrow('MAIL_FROM');
    expect(() => mailSettings(sender)).toThrow('RESEND_API_KEY');
    expect(mailSettings({ ...sender, RESEND_API_KEY: 'test-only' })).toEqual({
        from: sender.MAIL_FROM,
        brand: 'Example',
        transport: { host: 'smtp.resend.com', port: 465, secure: true, auth: { user: 'resend', pass: 'test-only' } },
    });
});

const actions: [Subject, string][] = [
    ['Verify your email', 'Verify email'],
    ['Reset your password', 'Reset password'],
    ['Confirm email change', 'Approve email change'],
];
it.each(actions)('renders an accessible button and a fallback for %s', async (subject, action) => {
    const url = 'https://example.test/confirm?token=sample&callbackURL=%2F';
    const { html, text } = await renderMail('Test & Co', subject, url);
    expect(html).toContain('Test &amp; Co');
    expect(html).toContain('<h1');
    expect(html).toContain(action);
    expect(html.split('href="' + url.replace('&', '&amp;') + '"')).toHaveLength(3);
    expect(text).toContain(subject);
    expect(text).toContain(url);
    await expect(renderMail('Example', subject)).rejects.toThrow('link');
    await expect(renderMail('Example', subject, 'javascript:void(0)')).rejects.toThrow('link');
});

it('keeps the password change notice free of links', async () => {
    const { text, html } = await renderMail('Example', 'Your password changed');
    expect(text).toContain('If you did not make this change');
    expect(html).toContain('Your password changed');
    expect(html).not.toContain('href=');
});
