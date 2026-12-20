import { env } from '@/app/env';
import { useEntrance } from '@/hooks/useEntrance';
import { Examples } from './Examples';
import { Health } from './Health';
import { Search } from './Search';
import s from './style.module.css';
import { Theme } from './Theme';

export default function Home() {
    const art = useEntrance(12, 0.32);
    return (
        <div className={s.page}>
            <header className={s.bar}>
                <strong>
                    <img src={import.meta.env.BASE_URL + 'icon.svg'} width="36" height="36" alt="" />
                    {env.VITE_APP_NAME}
                </strong>
                <a href="/sign-up">Create account</a>
                <a href="/sign-in">Sign in</a>
                <Search />
                <Theme />
            </header>
            <main id="main" tabIndex={-1}>
                <div className={s.hero}>
                    <small>REACT / NESTJS / POSTGRESQL</small>
                    <h1>
                        Project
                        <br />
                        workspace<span>.</span>
                    </h1>
                    <p>Plan your next project and keep your work private.</p>
                    <div ref={art} className={s.art} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                    </div>
                </div>
                <Health />
                <Examples />
            </main>
        </div>
    );
}
