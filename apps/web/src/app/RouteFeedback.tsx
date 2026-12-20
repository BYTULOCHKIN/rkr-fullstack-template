import type { ErrorComponentProps } from '@tanstack/react-router';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/Button/Button';
import { env } from './env';
import s from './RouteFeedback.module.css';

function Illustration({ missing }: { missing: boolean }) {
    return (
        <svg className={s.art} viewBox="0 0 320 212" fill="none" aria-hidden="true">
            <defs>
                <linearGradient id="sheet" x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="#aa98ff" />
                    <stop offset="1" stopColor="#4922ce" />
                </linearGradient>
            </defs>
            <ellipse cx="160" cy="196" rx="76" ry="6" fill="var(--tint)" />
            <g stroke="var(--accent)" strokeWidth="2" strokeLinecap="round">
                <path
                    d="M92 150C-30 180 44 49 75 94S-8 144 124 69M209 67C301 23 330 100 246 130"
                    strokeDasharray="4 7"
                    opacity=".5"
                />
                <path className={s.leftStar} d="M67 35v18m-9-9h18" />
                <path className={s.rightStar} d="M271 148v14m-7-7h14" />
                <path className={s.topStar} d="M225 23v10m-5-5h10" />
                <circle className={s.dot} cx="257" cy="85" r="4" />
            </g>
            <g transform="rotate(-10 153 104)">
                <rect
                    x="88"
                    y="30"
                    width="122"
                    height="148"
                    rx="17"
                    fill="var(--tint)"
                    transform="rotate(22 149 104)"
                />
                <path
                    d="M108 22h71l35 36v100q0 16-16 16h-90q-16 0-16-16V38q0-16 16-16"
                    fill="#4420b9"
                    transform="translate(-3 6)"
                />
                <path d="M108 22h71l35 36v100q0 16-16 16h-90q-16 0-16-16V38q0-16 16-16" fill="url(#sheet)" />
                <path d="M179 22v24q0 12 12 12h23" fill="#ded6ff" />
                {missing ? (
                    <text x="153" y="115" textAnchor="middle" fill="white" fontSize="42" fontWeight="700">
                        404
                    </text>
                ) : (
                    <path d="M154 68v40m0 19v1" stroke="white" strokeWidth="12" strokeLinecap="round" />
                )}
            </g>
            {missing && (
                <g className={s.lens} stroke="#321687" strokeWidth="9" strokeLinecap="round">
                    <path d="m224 153 24 26" />
                    <circle cx="205" cy="134" r="29" fill="#e6dfff" fillOpacity=".8" />
                    <path d="M190 132q1-10 11-13" stroke="white" strokeWidth="5" />
                </g>
            )}
        </svg>
    );
}

function RouteFeedback({ retry }: { retry?: () => void }) {
    const title = retry ? 'Something went wrong' : 'Page not found';
    return (
        <main id="main" tabIndex={-1} className={s.page}>
            <title>{`${title} · ${env.VITE_APP_NAME}`}</title>
            <div className={s.content}>
                <Illustration missing={!retry} />
                <div role={retry ? 'alert' : undefined}>
                    <h1>{title}</h1>
                    <p>
                        {retry
                            ? 'We couldn’t load this page. Please try again.'
                            : 'The link may be outdated or the address may be incorrect.'}
                    </p>
                </div>
                <div className={s.actions}>
                    {retry && (
                        <Button onClick={retry}>
                            <svg
                                aria-hidden="true"
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7" />
                            </svg>
                            Try again
                        </Button>
                    )}
                    <Link to="/" className={retry ? s.secondary : s.primary}>
                        <svg
                            aria-hidden="true"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z" />
                        </svg>
                        Go home
                    </Link>
                </div>
            </div>
        </main>
    );
}

export function NotFoundPage() {
    return <RouteFeedback />;
}

export function RouteErrorPage({ reset }: ErrorComponentProps) {
    return <RouteFeedback retry={reset} />;
}
