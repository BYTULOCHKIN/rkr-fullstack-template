const paths = {
    clients: 'M6 3h14v18H6zM3 7h4M3 12h4M3 17h4M15.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM9 17a4 4 0 0 1 8 0',
    trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    chart: 'M3 3v18h18M8 17v-7m5 7V4m5 13v-9',
    table: 'M3 4h18v16H3zM3 9h18M3 14h18M13 9v11',
    plus: 'M12 4v16M4 12h16',
    plusFolder: 'M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM12 10v7m-3.5-3.5h7',
    edit: 'm4 16 13-13 4 4-13 13-5 1zm10-10 4 4M12 21h9',
    settings:
        'M10 3h4l.6 2.5 2 .9 2.3-1.1 2 3.4-2 1.8v3l2 1.8-2 3.4-2.3-1.1-2 .9L14 21h-4l-.6-2.5-2-.9-2.3 1.1-2-3.4 2-1.8v-3l-2-1.8 2-3.4 2.3 1.1 2-.9zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    organization: 'M7 3h10M5 7h14M4 11h16a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z',
    check: 'm5 12 4 4L19 6',
    logo: 'M12 1v22M1 12h22M4 4l16 16M4 20 20 4',
    dashboard: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    projects: 'M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
    profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v1',
    security: 'm12 2 8 3v6q0 7-8 11-8-4-8-11V5zM9 12l2 2 4-5',
    sessions: 'M3 5h13v6M11 17H3V5M5 20h6M15 10h6v11h-6z',
    users: 'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 20v-1a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v1M17 5a3 3 0 0 1 0 6m1 4q4 1 4 5',
    appearance: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 3v18m3-17v16m3-14v12',
    panel: 'M3 4h18v16H3zM9 4v16',
    menu: 'M3 6h18M3 12h18M3 18h18',
    close: 'M5 5l14 14M5 19 19 5',
    expand: 'm8 9 4-4 4 4M8 15l4 4 4-4',
    out: 'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={name === 'logo' ? 3 : 1.7}
            strokeLinecap={name === 'logo' ? 'butt' : 'round'}
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d={paths[name]} />
        </svg>
    );
}
