const lines={
 map:'<path d="m3 5 6-2.5L15 5l6-2.5V19l-6 2.5L9 19l-6 2.5ZM9 2.5V19M15 5v16.5"/>',
 book:'<path d="M12 6v15c-3-2.5-6-3-10-2V4c4-1 7-.4 10 2Zm0 0c3-2.4 6-3 10-2v15c-4-1-7-.5-10 2Z"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.2 9a2.8 2.8 0 1 1 4.2 2.5c-1 .65-1.4 1-1.4 2.4M12 17h.01" stroke-width="1.85"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 small:'<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
 info:'<circle cx="12" cy="12" r="9.4"/><path d="M12 11v5m0-9v.15" stroke-width="2"/>',
 drag:'<rect x="5.6" y="1.7" width="12.8" height="20.6" rx="6.4"/><path d="M12 6v4"/>',
 reset:'<path d="M4 10a8.3 8.3 0 1 1 .8 6M3.5 4.5V10h5.7"/>',
 spot:'<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.1" fill="currentColor" stroke="none"/>',
 hidden:'<path d="m3 3 18 18M8 4.5A8.6 8.6 0 0 1 19.5 16M16 19.5A8.6 8.6 0 0 1 4.5 8"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
 search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
 expand:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7.2 10.5h6.6M10.5 7.2v6.6"/>',
 audio:'<path d="M3 15v-3a9 9 0 1 1 18 0v3M3 15a3 3 0 0 1 3-3h2v9H6a3 3 0 0 1-3-3zm18 0a3 3 0 0 0-3-3h-2v9h2a3 3 0 0 0 3-3z"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 location:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
 link:'<path d="m10 13.6 4-4M13.4 5l1.2-1.2a4.2 4.2 0 0 1 6 6L17 13.4a4.2 4.2 0 0 1-6 0M10.6 19l-1.2 1.2a4.2 4.2 0 0 1-6-6L7 10.6a4.2 4.2 0 0 1 6 0"/>'
}
export function icon(id){return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+lines[id]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
