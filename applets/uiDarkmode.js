/* =========================================================
   Afilia Toolbox – Applet: UI Darkmode
   Wird durch das Manifest vom Kernskript geladen und registriert
   sich selbst in der globalen Applet-Warteschlange.

   Der Darkmode ist ausschließlich an den Store-Zustand gebunden:
   aus = Standard, an = sofort aktiv nach dem Einschalten.
   ========================================================= */

(function () {
    'use strict';

    const ROOT_CLASS = 'afilia-ui-darkmode';

    /* Nur das UI-Applet aktiviert die dark:-Varianten des Spiels.
       Das Map-Darkmode-Applet berührt diese Klasse nicht. */

    const GAME_DARK_CLASS = 'dark';
    const STYLES_ID = 'afilia-applet-ui-darkmode-styles';

    /* =========================================================
       Styles
       ========================================================= */

    function injectStyles() {
        if (document.getElementById(STYLES_ID)) {
            return;
        }

        const style = document.createElement('style');

        style.id = STYLES_ID;

        style.textContent = `
            html.${ROOT_CLASS} {
                color-scheme: dark;
            }

            /* Grundfläche abdunkeln, ohne Spiel-Canvas/Map zu invertieren. */
            html.${ROOT_CLASS} body {
                background-color: #0f1217 !important;
                color: #e5e7eb;
            }

            /* Helle Standardflächen der Oberfläche sanft abdunkeln. */
            html.${ROOT_CLASS} body .bg-white,
            html.${ROOT_CLASS} body .bg-gray-50,
            html.${ROOT_CLASS} body .bg-gray-100,
            html.${ROOT_CLASS} body .bg-slate-50,
            html.${ROOT_CLASS} body .bg-slate-100,
            html.${ROOT_CLASS} body .bg-zinc-50,
            html.${ROOT_CLASS} body .bg-neutral-50 {
                background-color: #1a1f27 !important;
                color: #e5e7eb !important;
            }

            html.${ROOT_CLASS} body .bg-gray-200,
            html.${ROOT_CLASS} body .bg-slate-200,
            html.${ROOT_CLASS} body .bg-zinc-200 {
                background-color: #232933 !important;
                color: #e5e7eb !important;
            }

            html.${ROOT_CLASS} body .text-black,
            html.${ROOT_CLASS} body .text-gray-900,
            html.${ROOT_CLASS} body .text-slate-900,
            html.${ROOT_CLASS} body .text-zinc-900 {
                color: #f4f4f5 !important;
            }

            html.${ROOT_CLASS} body .text-gray-700,
            html.${ROOT_CLASS} body .text-gray-800,
            html.${ROOT_CLASS} body .text-slate-700,
            html.${ROOT_CLASS} body .text-slate-800 {
                color: #d4d4d8 !important;
            }

            html.${ROOT_CLASS} body .text-gray-600,
            html.${ROOT_CLASS} body .text-gray-500,
            html.${ROOT_CLASS} body .text-gray-400 {
                color: #a1a1aa !important;
            }

            html.${ROOT_CLASS} body .border-gray-200,
            html.${ROOT_CLASS} body .border-gray-300,
            html.${ROOT_CLASS} body .border-slate-200,
            html.${ROOT_CLASS} body .border-slate-300 {
                border-color: #3f4652 !important;
            }

            html.${ROOT_CLASS} body input,
            html.${ROOT_CLASS} body textarea,
            html.${ROOT_CLASS} body select {
                background-color: #181c23 !important;
                color: #f4f4f5 !important;
                border-color: #3f4652 !important;
            }

            html.${ROOT_CLASS} body input::placeholder,
            html.${ROOT_CLASS} body textarea::placeholder {
                color: #a1a1aa !important;
            }

            /* Leitstellenübersicht: Radix-Slots und Tailwind-Varianten
               mit Schrägstrich lassen sich nicht über .border-gray-200
               treffen, deshalb hier über den class-Teil. */

            html.${ROOT_CLASS} body [data-slot="sheet-header"] h2[data-slot="sheet-title"] {
                color: #f4f4f5 !important;
            }

            html.${ROOT_CLASS} body [data-slot="sheet-header"] button[aria-label="Schließen"] {
                background-color: #1f242c !important;
                border-color: #3f4652 !important;
                color: #f87171 !important;
            }

            html.${ROOT_CLASS} body [data-slot="sheet-header"] button[aria-label="Schließen"]:hover {
                background-color: rgba(239, 68, 68, 0.14) !important;
                border-color: rgba(239, 68, 68, 0.4) !important;
                color: #fca5a5 !important;
            }

            html.${ROOT_CLASS} body [data-slot="tabs-list"] {
                border-color: #3f4652 !important;
                background-color: #1b2028 !important;
            }

            html.${ROOT_CLASS} body [data-slot="tabs-list"] [data-slot="tabs-trigger"] {
                color: #a1a1aa !important;
            }

            html.${ROOT_CLASS} body [data-slot="tabs-list"] [data-slot="tabs-trigger"][data-state="active"] {
                background-color: #2b3340 !important;
                color: #f4f4f5 !important;
                box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4) !important;
            }

            html.${ROOT_CLASS} body button[class~="bg-background"] {
                background-color: #232933 !important;
                border-color: #3f4652 !important;
                color: #e5e7eb !important;
            }

            html.${ROOT_CLASS} body button[class~="bg-background"]:hover {
                background-color: #2b3340 !important;
                color: #f4f4f5 !important;
            }

            html.${ROOT_CLASS} body [class~="border-gray-200/80"] {
                border-color: #3f4652 !important;
            }

            html.${ROOT_CLASS} body [class~="border-orange-200"] {
                border-color: rgba(249, 115, 22, 0.32) !important;
            }

            html.${ROOT_CLASS} body [class~="hover:border-orange-300"]:hover {
                border-color: rgba(249, 115, 22, 0.55) !important;
            }

            html.${ROOT_CLASS} body [class~="bg-orange-50"] {
                background-color: rgba(249, 115, 22, 0.14) !important;
            }

            html.${ROOT_CLASS} body [class~="text-orange-700"] {
                color: #fdba74 !important;
            }

            html.${ROOT_CLASS} body [class~="bg-blue-100"] {
                background-color: rgba(59, 130, 246, 0.16) !important;
            }

            html.${ROOT_CLASS} body [class~="text-blue-700"] {
                color: #93c5fd !important;
            }

            html.${ROOT_CLASS} body [class~="hover:bg-red-50"]:hover {
                background-color: rgba(239, 68, 68, 0.14) !important;
            }

            /* Fahrzeug-Store: neutral-Palette und Filter-Buttons.
               Ohne diese Regeln bleiben text-neutral-900/500/400
               auf den abgedunkelten Karten dunkel bzw. grau. */

            html.${ROOT_CLASS} body [class~="bg-neutral-50"] {
                background-color: #1b2028 !important;
            }

            html.${ROOT_CLASS} body [class~="bg-neutral-100"] {
                background-color: #232933 !important;
            }

            html.${ROOT_CLASS} body [class~="border-neutral-100"],
            html.${ROOT_CLASS} body [class~="border-neutral-200"],
            html.${ROOT_CLASS} body [class~="border-neutral-300"] {
                border-color: #3f4652 !important;
            }

            html.${ROOT_CLASS} body [class~="hover:border-neutral-300"]:hover {
                border-color: #525b69 !important;
            }

            html.${ROOT_CLASS} body [class~="divide-neutral-100"] > * {
                border-color: #3f4652 !important;
            }

            html.${ROOT_CLASS} body [class~="text-neutral-900"],
            html.${ROOT_CLASS} body [class~="hover:text-neutral-900"]:hover {
                color: #f4f4f5 !important;
            }

            html.${ROOT_CLASS} body [class~="text-neutral-700"] {
                color: #e4e4e7 !important;
            }

            html.${ROOT_CLASS} body [class~="text-neutral-600"] {
                color: #d4d4d8 !important;
            }

            html.${ROOT_CLASS} body [class~="text-neutral-500"] {
                color: #c4c9d2 !important;
            }

            html.${ROOT_CLASS} body [class~="text-neutral-400"] {
                color: #aab2bf !important;
            }

            html.${ROOT_CLASS} body [class~="text-dark/70"] {
                color: #d4d4d8 !important;
            }

            html.${ROOT_CLASS} body [class~="hover:bg-dark/5"]:hover {
                background-color: #2b3340 !important;
            }

            html.${ROOT_CLASS} body [class~="hover:border-dark/20"]:hover {
                border-color: #525b69 !important;
            }
        `;

        document.head.appendChild(style);
    }

    /* =========================================================
       Darkmode
       ========================================================= */

    function applyDarkMode() {
        document.documentElement.classList.add(ROOT_CLASS);
        document.documentElement.classList.add(GAME_DARK_CLASS);
    }

    function clearDarkMode() {
        document.documentElement.classList.remove(ROOT_CLASS);
        document.documentElement.classList.remove(GAME_DARK_CLASS);
    }

    /* =========================================================
       Applet lifecycle
       ========================================================= */

    async function init() {
        injectStyles();
        applyDarkMode();
    }

    function onScan() {
        applyDarkMode();
    }

    function dispose() {
        clearDarkMode();

        document.getElementById(STYLES_ID)?.remove();
    }

    window.__AFILIA_APPLET_QUEUE__ =
        window.__AFILIA_APPLET_QUEUE__ || [];

    window.__AFILIA_APPLET_QUEUE__.push({
        id: 'uiDarkmode',
        name: 'UI Darkmode',
        description:
            'Dunkelt die Rescue-OS-Oberfläche inklusive Leitstellenübersicht automatisch ab, solange das Applet im Store aktiv ist.',
        version: '1.1.0',
        defaultEnabled: false,
        init,
        onScan,
        dispose
    });
})();
