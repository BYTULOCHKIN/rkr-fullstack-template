import { useId } from 'react';
import s from './art.module.css';

export function ContactArt() {
    const id = useId();
    return (
        <svg className={s.art} viewBox="0 0 320 212" fill="none" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id={id + '-face'} x1="0" y1="0" x2=".9" y2="1">
                    <stop stopColor="var(--card-light, #666)" />
                    <stop offset=".48" stopColor="var(--card-mid, #363636)" />
                    <stop offset="1" stopColor="#171717" />
                </linearGradient>
                <linearGradient id={id + '-paper'} x1="0" y1="0" x2="1" y2=".8">
                    <stop stopColor="#fff" />
                    <stop offset="1" stopColor="#c3c3c3" />
                </linearGradient>
                <radialGradient id={id + '-shadow'}>
                    <stop stopColor="currentColor" stopOpacity=".17" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </radialGradient>
            </defs>
            <ellipse cx="162" cy="192" rx="94" ry="9" fill={'url(#' + id + '-shadow)'} />
            <g stroke="currentColor" strokeLinecap="round">
                <path
                    d="M86 162C35 171 14 143 47 119C65 106 82 123 64 130S22 122 49 96Q71 74 121 71M212 58C286 26 310 66 265 92Q244 103 222 103"
                    strokeDasharray="3 6"
                    strokeWidth="1.6"
                    opacity=".38"
                />
                <path data-part="west" d="M52 48v19M42.5 57.5h19" strokeWidth="3" />
                <path data-part="east" d="M277 126v14m-7-7h14" strokeWidth="2.5" />
                <path data-part="north" d="M221 20v12m-6-6h12" strokeWidth="2.5" />
                <circle data-part="dot" cx="81" cy="34" r="3" fill="currentColor" />
                <circle cx="249" cy="174" r="2" fill="currentColor" />
            </g>
            <g transform="rotate(12 165 102)">
                <rect x="93" y="47" width="155" height="102" rx="14" fill="#8c8c8c" />
                <rect
                    x="93"
                    y="43"
                    width="155"
                    height="102"
                    rx="14"
                    fill={'url(#' + id + '-paper)'}
                    stroke="#aaa"
                    strokeWidth="1.5"
                />
                <path d="M108 61h39m53 0h32m-14 12h14" stroke="#a2a2a2" strokeWidth="5" strokeLinecap="round" />
            </g>
            <g data-part="card">
                <g transform="rotate(-9 154 115)">
                    <rect
                        x="73"
                        y="68"
                        width="163"
                        height="105"
                        rx="15"
                        fill="#0c0c0c"
                        stroke="#888"
                        strokeWidth="1.5"
                    />
                    <rect
                        x="73"
                        y="62"
                        width="163"
                        height="105"
                        rx="15"
                        fill={'url(#' + id + '-face)'}
                        stroke="#888"
                        strokeWidth="1.5"
                    />
                    <path d="M75 84v-7q0-13 13-13h130" stroke="white" opacity=".28" strokeWidth="2" />
                    <circle cx="116" cy="111" r="26" fill="#181818" stroke="#787878" />
                    <circle cx="116" cy="104" r="8.5" fill="#fafafa" />
                    <path d="M99 124a17.5 13 0 0 1 34 0q-17 15-34 0" fill={'url(#' + id + '-paper)'} />
                    <path d="M156 97h45" stroke="#f8f8f8" strokeWidth="7" strokeLinecap="round" />
                    <path d="M156 113h60m-60 12h32" stroke="#aaa" strokeWidth="4.5" strokeLinecap="round" />
                    <path d="M94 150h19m7 0h6" stroke="#a8a8a8" strokeWidth="3" strokeLinecap="round" />
                </g>
            </g>
            <g data-part="add">
                <circle cx="222" cy="149" r="26" fill="#111" />
                <circle cx="222" cy="145" r="25" fill="var(--badge, #fafafa)" stroke="#242424" strokeWidth="2" />
                <path d="M211 145h22m-11-11v22" stroke="var(--plus, #181818)" strokeWidth="4.5" strokeLinecap="round" />
            </g>
        </svg>
    );
}
