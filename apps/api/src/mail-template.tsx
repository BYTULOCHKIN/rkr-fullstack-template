import { render } from '@react-email/render';

const templates = {
    'Organization invitation': {
        description: 'You have been invited to join',
        action: 'Review invitation',
        notice: 'This link expires in seven days. If you did not expect this invitation, ignore this message.',
    },
    'Verify your email': {
        description: 'Confirm this email address to finish setting up your account and sign in.',
        action: 'Verify email',
        notice: 'If you did not request verification, you can ignore this email.',
    },
    'Reset your password': {
        description: 'We received a request to reset your password. Follow the link to choose a new one.',
        action: 'Reset password',
        notice: 'If you did not request this, ignore this email. Your password will stay the same.',
    },
    'Confirm email change': {
        description:
            'Someone requested a new email address for your account. Approve the change here, then verify the new address in its inbox.',
        action: 'Approve email change',
        notice: 'If this was not you, do not approve the change. Sign in and review your active sessions.',
    },
    'Two-factor authentication enabled': {
        description: 'Your account now uses an authenticator app. Keep your backup codes in a safe place.',
        action: null,
        notice: 'If you did not enable this, contact your administrator immediately.',
    },
    'Two-factor authentication disabled': {
        description: 'Your account no longer requires an authenticator code when you sign in.',
        action: null,
        notice: 'If this was not you, reset your password and review your active sessions immediately.',
    },
    'New backup codes generated': {
        description: 'Your previous backup codes have been replaced and can no longer be used.',
        action: null,
        notice: 'If you did not request new codes, review your account security immediately.',
    },
    'Your password changed': {
        description: 'Your account password has been updated. Use the new password the next time you sign in.',
        action: null,
        notice: 'If you did not make this change, go directly to the sign-in page, reset your password and review your active sessions.',
    },
};

export type Subject = keyof typeof templates;

export async function renderMail(brand: string, subject: Subject, url?: string, team?: string) {
    const { description: copy, action, notice } = templates[subject];
    const description = team ? copy + ' ' + team + '.' : copy;
    if (action && (!url || !['https:', 'http:'].includes(new URL(url).protocol)))
        throw Error('Missing or invalid email link');
    const text = [brand, subject, description, action && action + ': ' + url, notice].filter(Boolean).join('\n\n');
    const html = await render(
        <html lang="en">
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>{subject}</title>
            </head>
            <body style={{ margin: 0, backgroundColor: '#f5f5f5', color: '#141414', fontFamily: 'Arial, sans-serif' }}>
                <div style={{ display: 'none', maxHeight: 0, overflow: 'hidden' }}>{description}</div>
                <table role="presentation" width="100%" cellSpacing="0" cellPadding="0">
                    <tbody>
                        <tr>
                            <td style={{ padding: '32px 12px' }}>
                                <table
                                    role="presentation"
                                    width="100%"
                                    align="center"
                                    cellSpacing="0"
                                    cellPadding="0"
                                    style={{ maxWidth: 544, backgroundColor: '#ffffff', border: '1px solid #dedede' }}
                                >
                                    <tbody>
                                        <tr>
                                            <td
                                                style={{
                                                    backgroundColor: '#101010',
                                                    color: '#ffffff',
                                                    padding: '21px 26px',
                                                    font: 'bold 18px monospace',
                                                }}
                                            >
                                                <span aria-hidden="true" style={{ fontSize: 22 }}>
                                                    ✳
                                                </span>
                                                &nbsp; {brand}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style={{ padding: '32px 26px' }}>
                                                <h1
                                                    style={{
                                                        margin: '0 0 16px',
                                                        font: 'bold 26px/1.2 monospace',
                                                        letterSpacing: '-1px',
                                                    }}
                                                >
                                                    {subject}
                                                </h1>
                                                <p style={{ margin: 0, fontSize: 16, lineHeight: '24px' }}>
                                                    {description}
                                                </p>
                                                {action && url && (
                                                    <>
                                                        <p style={{ margin: '26px 0' }}>
                                                            <a
                                                                style={{
                                                                    display: 'inline-block',
                                                                    backgroundColor: '#141414',
                                                                    border: '14px solid #141414',
                                                                    color: '#ffffff',
                                                                    font: 'bold 15px monospace',
                                                                    textDecoration: 'none',
                                                                }}
                                                                href={url}
                                                            >
                                                                {action} →
                                                            </a>
                                                        </p>
                                                        <p
                                                            style={{
                                                                margin: 0,
                                                                color: '#525252',
                                                                fontSize: 14,
                                                                lineHeight: '21px',
                                                            }}
                                                        >
                                                            Or copy this link into your browser
                                                            <br />
                                                            <a
                                                                style={{ wordBreak: 'break-all', color: '#404040' }}
                                                                href={url}
                                                            >
                                                                {url}
                                                            </a>
                                                        </p>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td
                                                style={{
                                                    padding: '20px 26px',
                                                    borderTop: '1px solid #dedede',
                                                    color: '#525252',
                                                    fontSize: 14,
                                                    lineHeight: '21px',
                                                }}
                                            >
                                                {notice}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </body>
        </html>,
    );
    return { html, text };
}
