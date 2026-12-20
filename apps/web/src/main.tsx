import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppProviders } from '@/app/AppProviders';
import { env } from '@/app/env';

import '@/styles/index.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-700.css';

if (import.meta.env.DEV && import.meta.env.MODE === 'scan')
    void import('react-scan').then(({ scan }) => {
        return scan({ enabled: true });
    });
document.title = env.VITE_APP_NAME;
ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
        <AppProviders />
    </React.StrictMode>
);
