/* =========================================================
   Afilia Toolbox – Applet: AAO-Kategorien
   Wird als @require vom Kernskript geladen und registriert
   sich selbst in der globalen Applet-Warteschlange.
   ========================================================= */

(function () {
    'use strict';

    const AAO_SETTINGS_PANEL_ID = 'afilia-aao-category-panel';
    const AAO_DISPATCH_PANEL_ID = 'afilia-aao-dispatch-panel';
    const UNCATEGORIZED_ORDER_KEY = 'aaoUncategorizedOrder';
    const STYLES_ID = 'afilia-applet-aao-styles';

    const DEFAULT_CATEGORIES = [
        {
            id: 'fire',
            name: 'Brandbekämpfung',
            collapsed: false
        },
        {
            id: 'technical',
            name: 'Technische Hilfe',
            collapsed: false
        },
        {
            id: 'medical',
            name: 'Rettungsdienst',
            collapsed: false
        }
    ];

    let api = null;

    let categories = [];
    let assignments = {};
    let alwaysCollapseCategories = false;

    const aaoCatalog = new Map();
    const selectedAAOs = new Set();
    const originalAAORows = new Map();

    let lastDispatchContainer = null;
    let lastSettingsSection = null;

    let dispatchSearchValue = '';
    let draggedCategoryID = null;
    let draggedAAOKey = null;
    let uncategorizedAAOOrder = [];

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
            #${AAO_SETTINGS_PANEL_ID} {
                position: relative;
                z-index: 10;
                width: 100%;
                margin-bottom: 12px;
            }

            .afilia-settings-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 12px 14px;
                margin-bottom: 10px;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                background: #ffffff;
            }

            .afilia-settings-title {
                font-size: 18px;
                font-weight: 700;
                color: #111827;
            }

            .afilia-settings-subtitle {
                margin-top: 2px;
                font-size: 12px;
                color: #6b7280;
            }

            .afilia-settings-actions {
                display: flex;
                align-items: center;
                gap: 10px;
                flex-wrap: wrap;
            }

            .afilia-settings-option {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                font-size: 12px;
                color: #374151;
                user-select: none;
                cursor: pointer;
            }

            .afilia-settings-option input {
                width: 14px;
                height: 14px;
                cursor: pointer;
            }

            .afilia-add-category {
                border: 0;
                border-radius: 8px;
                padding: 8px 12px;
                background: #ef4444;
                color: white;
                font-weight: 600;
                cursor: pointer;
            }

            .afilia-add-category:hover {
                background: #dc2626;
            }

            .afilia-settings-empty-hint {
                margin-bottom: 10px;
                padding: 10px 14px;
                border: 1px dashed #d1d5db;
                border-radius: 12px;
                background: #f9fafb;
                font-size: 12px;
                color: #6b7280;
            }

            .afilia-settings-category {
                margin-bottom: 10px;
                border: 1px solid #e5e7eb;
                border-radius: 12px;
                overflow: hidden;
                background: white;
            }

            .afilia-settings-category-header {
                display: flex;
                align-items: center;
                gap: 8px;
                min-height: 46px;
                padding: 8px 12px;
                background: #f9fafb;
                border-bottom: 1px solid #e5e7eb;
            }

            .afilia-category-collapse {
                width: 28px;
                height: 28px;
                border: 0;
                background: transparent;
                cursor: pointer;
                color: #6b7280;
            }

            .afilia-category-drag-handle {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 20px;
                height: 28px;
                color: #9ca3af;
                cursor: grab;
                font-size: 16px;
                letter-spacing: 0;
                user-select: none;
            }

            .afilia-category-drag-handle:hover {
                color: #4b5563;
            }

            .afilia-category-drag-handle:active {
                cursor: grabbing;
            }

            .afilia-category-dragging {
                opacity: 0.55;
            }

            .afilia-category-drop-target {
                border-color: #ef4444;
                box-shadow: 0 0 0 2px #fee2e2;
            }

            .afilia-category-name {
                flex: 1;
                font-weight: 700;
                color: #111827;
            }

            .afilia-category-actions {
                display: flex;
                gap: 4px;
            }

            .afilia-category-actions button {
                width: 30px;
                height: 30px;
                border: 0;
                border-radius: 7px;
                background: transparent;
                cursor: pointer;
                color: #6b7280;
            }

            .afilia-category-actions button:hover {
                background: #e5e7eb;
                color: #111827;
            }

            .afilia-category-actions button:disabled {
                opacity: 0.35;
                cursor: default;
            }

            .afilia-category-actions button:disabled:hover {
                background: transparent;
                color: #6b7280;
            }

            .afilia-category-delete:hover {
                color: #dc2626 !important;
                background: #fee2e2 !important;
            }

            .afilia-settings-category-content {
                padding: 8px;
            }

            .afilia-settings-aao-row {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 9px 10px;
                border-radius: 9px;
            }

            .afilia-settings-aao-row:hover {
                background: #f9fafb;
            }

            .afilia-settings-aao-info {
                flex: 1;
                min-width: 0;
            }

            .afilia-settings-aao-name {
                font-size: 14px;
                font-weight: 600;
                color: #111827;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .afilia-settings-aao-summary {
                margin-top: 2px;
                font-size: 11px;
                font-family: monospace;
                color: #6b7280;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .afilia-settings-aao-select {
                min-width: 170px;
                max-width: 230px;
                height: 34px;
                padding: 0 8px;
                border: 1px solid #d1d5db;
                border-radius: 8px;
                background: white;
                color: #111827;
                cursor: pointer;
            }

            .afilia-settings-edit {
                width: 34px;
                height: 34px;
                flex-shrink: 0;
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                background: white;
                cursor: pointer;
            }

            .afilia-settings-edit:hover {
                background: #f3f4f6;
            }

            .afilia-settings-delete {
                width: 34px;
                height: 34px;
                flex-shrink: 0;
                border: 1px solid #fecaca;
                border-radius: 8px;
                background: white;
                color: #dc2626;
                cursor: pointer;
            }

            .afilia-settings-delete:hover {
                background: #fee2e2;
            }

            .afilia-aao-drag-handle {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                width: 20px;
                height: 28px;
                color: #9ca3af;
                cursor: grab;
                font-size: 16px;
                letter-spacing: 0;
                user-select: none;
            }

            .afilia-aao-drag-handle:hover {
                color: #4b5563;
            }

            .afilia-aao-drag-handle:active {
                cursor: grabbing;
            }

            .afilia-aao-dragging {
                opacity: 0.55;
            }

            .afilia-aao-drop-target {
                border-color: #ef4444;
                box-shadow: 0 0 0 2px #fee2e2;
            }

            #${AAO_DISPATCH_PANEL_ID} {
                width: 100%;
                padding-bottom: 6px;
            }

            .afilia-dispatch-category {
                margin-bottom: 8px;
            }

            .afilia-dispatch-category-header {
                width: 100%;
                min-height: 42px;
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 12px;
                border: 1px solid #e5e7eb;
                border-radius: 10px;
                background: #f9fafb;
                color: #111827;
                cursor: pointer;
                text-align: left;
            }

            .afilia-dispatch-category-header:hover {
                background: #f3f4f6;
            }

            .afilia-dispatch-category-arrow {
                width: 18px;
                flex-shrink: 0;
                color: #6b7280;
                font-size: 11px;
            }

            .afilia-dispatch-category-name {
                flex: 1;
                font-weight: 700;
                font-size: 14px;
            }

            .afilia-dispatch-category-count {
                min-width: 24px;
                padding: 2px 7px;
                border-radius: 999px;
                background: #e5e7eb;
                color: #4b5563;
                font-size: 11px;
                font-weight: 700;
                text-align: center;
            }

            .afilia-dispatch-category-content {
                display: flex;
                flex-direction: column;
                gap: 8px;
                padding-top: 8px;
            }

            .afilia-dispatch-category-content
            > [data-afilia-aao-key] {
                min-height: 60px;
            }

            .afilia-dispatch-category-content
            > [data-afilia-aao-key]:hover {
                border-color: #fca5a5 !important;
            }

            .afilia-dispatch-uncategorized {
                cursor: default;
            }

            .afilia-dispatch-uncategorized:hover {
                background: #f9fafb;
            }

            .afilia-aao-selected {
                border-color: #ef4444 !important;
                background-color: #fef2f2 !important;
            }

            .afilia-aao-dispatch-item {
                user-select: none;
                -webkit-user-select: none;
            }

            .afilia-aao-dispatch-item:focus-visible {
                outline: 2px solid #ef4444;
                outline-offset: 2px;
            }

            .afilia-aao-dispatch-item:hover {
                transform: translateY(-1px);
            }

            @media (max-width: 640px) {
                .afilia-settings-aao-row {
                    flex-wrap: wrap;
                }

                .afilia-settings-aao-info {
                    width: 100%;
                    flex-basis: 100%;
                }

                .afilia-settings-aao-select {
                    flex: 1;
                    min-width: 0;
                    max-width: none;
                }
            }
        `;

        document.head.appendChild(style);
    }

    /* =========================================================
       Load / save
       ========================================================= */

    async function loadData() {
        categories = await api.dbGet('categories');

        if (!Array.isArray(categories) || categories.length === 0) {
            categories = DEFAULT_CATEGORIES.map(category => ({
                ...category
            }));

            await api.dbSet('categories', categories);
        }

        assignments = await api.dbGet('assignments') || {};

        uncategorizedAAOOrder = await api.dbGet(
            UNCATEGORIZED_ORDER_KEY
        );

        if (!Array.isArray(uncategorizedAAOOrder)) {
            uncategorizedAAOOrder = [];
        }

        alwaysCollapseCategories = !!(await api.dbGet(
            'alwaysCollapseCategories'
        ));
    }

    async function saveCategories() {
        await api.dbSet('categories', categories);
    }

    async function saveAssignments() {
        await api.dbSet('assignments', assignments);
    }

    async function saveAlwaysCollapseCategories() {
        await api.dbSet(
            'alwaysCollapseCategories',
            alwaysCollapseCategories
        );
    }

    async function saveUncategorizedAAOOrder() {
        await api.dbSet(
            UNCATEGORIZED_ORDER_KEY,
            uncategorizedAAOOrder
        );
    }

    /* =========================================================
       Category helpers
       ========================================================= */

    function findCategory(categoryID) {
        return categories.find(
            category => category.id === categoryID
        );
    }

    function getCategoryForAAO(key) {
        const categoryID = assignments[key];

        if (!categoryID) {
            return null;
        }

        return findCategory(categoryID) || null;
    }

    async function moveCategoryBefore(categoryID, targetCategoryID) {
        const sourceIndex = categories.findIndex(
            category => category.id === categoryID
        );

        const targetIndex = categories.findIndex(
            category => category.id === targetCategoryID
        );

        if (
            sourceIndex < 0 ||
            targetIndex < 0 ||
            sourceIndex === targetIndex
        ) {
            return;
        }

        const [category] = categories.splice(sourceIndex, 1);

        const adjustedTargetIndex =
            sourceIndex < targetIndex
                ? targetIndex - 1
                : targetIndex;

        categories.splice(adjustedTargetIndex, 0, category);

        await saveCategories();

        renderSettingsPanel();
        renderDispatchPanel();
    }

    const DEBUG = true;

    function aaoLog(...args) {
        if (DEBUG) {
            console.debug('[Afilia AAO]', ...args);
        }
    }

    function normalizeText(value) {
        return String(value || '')
            .replace(/\\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function elementText(element) {
        return normalizeText(element?.textContent);
    }

    function findByText(root, selector, text, exact = false) {
        const wanted = normalizeText(text);

        if (!wanted) {
            return null;
        }

        const nodes = Array.from(
            (root || document).querySelectorAll(selector || '*')
        );

        return nodes.find(node => {
            const current = elementText(node);

            if (exact) {
                return current === wanted;
            }

            return current.includes(wanted);
        }) || null;
    }

    function listByPredicate(root, selector, predicate) {
        return Array.from((root || document).querySelectorAll(selector || 'div'))
            .filter(element => {
                try {
                    return !!predicate(element);
                } catch {
                    return false;
                }
            });
    }

    function getDialogCandidates() {
        const selectors = [
            '[role="dialog"][data-slot="sheet-content"]',
            '[role="dialog"][data-slot="dialog-content"]',
            '[role="dialog"]',
            '[data-slot="sheet-content"]',
            '[data-slot="dialog-content"]'
        ];

        const result = new Set();

        for (const selector of selectors) {
            document.querySelectorAll(selector).forEach(element => {
                result.add(element);
            });
        }

        return Array.from(result);
    }

    function isEditLikeButton(button) {
        if (!button) {
            return false;
        }

        const svg = button.querySelector('svg');
        const svgClass = String(svg?.getAttribute('class') || '').toLowerCase();
        const title = String(button.getAttribute('title') || '').toLowerCase();
        const ariaLabel = String(button.getAttribute('aria-label') || '').toLowerCase();
        const text = String(button.textContent || '').toLowerCase();

        if (button.matches('[data-slot="button"]')) {
            return true;
        }

        if (button.matches('[data-slot="alert-dialog-trigger"]')) {
            return false;
        }

        return (
            svgClass.includes('pencil') ||
            svgClass.includes('edit') ||
            svgClass.includes('square-pen') ||
            title.includes('bearbeiten') ||
            title.includes('edit') ||
            ariaLabel.includes('bearbeiten') ||
            ariaLabel.includes('edit') ||
            /bearbeiten|edit/.test(text)
        );
    }

    function isDeleteLikeButton(button) {
        if (!button) {
            return false;
        }

        const svg = button.querySelector('svg');
        const svgClass = String(svg?.getAttribute('class') || '').toLowerCase();
        const title = String(button.getAttribute('title') || '').toLowerCase();
        const ariaLabel = String(button.getAttribute('aria-label') || '').toLowerCase();
        const text = String(button.textContent || '').toLowerCase();

        if (button.matches('[data-slot="alert-dialog-trigger"]')) {
            return true;
        }

        return (
            svgClass.includes('trash') ||
            svgClass.includes('delete') ||
            title.includes('löschen') ||
            title.includes('loeschen') ||
            title.includes('delete') ||
            ariaLabel.includes('löschen') ||
            ariaLabel.includes('loeschen') ||
            ariaLabel.includes('delete') ||
            /löschen|loeschen|delete/.test(text)
        );
    }

    function hasNameLikeElement(element) {
        return !!element.querySelector(
            'span.font-semibold, div.font-semibold, ' +
            '[class*="font-semibold"], [class*="font-bold"]'
        );
    }

    function hasSummaryLikeElement(element) {
        return !!element.querySelector(
            'span.font-mono, div.font-mono, ' +
            '[class*="font-mono"], [class*="text-gray"]'
        );
    }

    /* =========================================================
       AAO discovery
       ========================================================= */

    /* -----------------------------------------------------
       Eine AAO-Zeile wird an ihren Bestandteilen erkannt, nicht
       am Ziehgriff.

       Das Spiel rendert bei einer einzigen AAO eine schlichte
       Zeile: kein „data-slot", keine id, kein Griff. Erst ab
       zwei AAOs erscheint die sortierbare Zeile mit dem Griff
       „AAO verschieben". Eine Erkennung am Griff sieht deshalb
       bei genau einer AAO keine Liste – und räumt dann den
       Katalog, als gäbe es keine AAO.

       In beiden Gestaltungen vorhanden sind dagegen der Name
       („span.font-semibold"), die Kurzbeschreibung
       („span.font-mono") sowie die beiden Aktionen: ein Stift
       („button[data-slot=button]") und der Löschdialog
       („button[data-slot=alert-dialog-trigger]"). Das
       Formular „Neue AAO" hat keine dieser Aktionen und wird
       deshalb nicht als Zeile gelesen.
       ----------------------------------------------------- */

    const SETTINGS_ROW_EDIT_SELECTOR = 'button[data-slot="button"]';
    const SETTINGS_ROW_DELETE_SELECTOR =
        'button[data-slot="alert-dialog-trigger"]';

    /* Selektoren basierend auf der aktuellen DOM (keine Guesses) */
    const SETTINGS_DIALOG_SELECTOR =
        '[role="dialog"][data-slot="sheet-content"]';
    const SETTINGS_ROW_SELECTOR =
        'div[data-slot="sortable-item"]';
    const SETTINGS_LIST_SELECTOR =
        'div[data-slot="sortable-content"]';
    const SETTINGS_NAME_SELECTOR =
        'span.font-semibold.text-sm.text-gray-900';
    const SETTINGS_SUMMARY_SELECTOR =
        'span.font-mono';

    const DISPATCH_DIALOG_TEXT = 'Fahrzeuge alarmieren';
    const DISPATCH_CARD_SELECTOR =
        'div.flex.items-center.gap-3';
    const DISPATCH_NAME_SELECTOR =
        'div.font-semibold.text-sm.text-gray-900';
    const DISPATCH_SUMMARY_SELECTOR =
        'div.text-xs.text-gray-500.font-mono';

    /* -----------------------------------------------------
       Eine Zeile wird an ihren Bestandteilen erkannt: Name
       („span.font-semibold"), Kurzbeschreibung
       („span.font-mono") und die beiden Aktionen (Stift und
       Löschdialog). Das ist in beiden vom Spiel gerenderten
       Zeilengestaltungen vorhanden – unabhaengig davon, ob der
       Ziehgriff da ist oder nicht.

       Das Formular „Neue AAO" hat diese Aktionen nicht und wird
       deshalb nie als Zeile gelesen.
       ----------------------------------------------------- */

    function isAAORow(element) {
        if (!element || !element.matches(SETTINGS_ROW_SELECTOR)) {
            return false;
        }

        if (element.querySelector(`#${AAO_SETTINGS_PANEL_ID}`)) {
            return false;
        }

        if (element.closest(`#${AAO_SETTINGS_PANEL_ID}`)) {
            return false;
        }

        const nameElement = element.querySelector(SETTINGS_NAME_SELECTOR);

        if (!nameElement || !nameElement.textContent.trim()) {
            return false;
        }

        const editButton = element.querySelector(SETTINGS_ROW_EDIT_SELECTOR);

        const deleteButton = element.querySelector(
            SETTINGS_ROW_DELETE_SELECTOR
        );

        return !!editButton || !!deleteButton;
    }

    /* -----------------------------------------------------
       Der Container wird nicht mehr an einem data-slot
       festgemacht – der hat sich in der aktuellen Fassung des
       Spiels geaendert und ist derzeit gar nicht mehr vorhanden.
       Gesucht wird die Liste als gemeinsamer Elternknoten der
       erkannten Zeilen. Das gilt fuer beide Zeilengestaltungen
       und haengt nicht an Klassen oder Attributen der Liste.
       ----------------------------------------------------- */

    function getSettingsAAORows() {
        /* Die Suche bleibt auf dem Abschnitt der Einstellungen.
           Das Spiel öffnet Fenster nebeneinander; eine ähnlich
           aufgebaute Liste in einem anderen Fenster gehört nicht
           zu diesem Applet. */

        const scope = findSettingsAAOSection() || document;

        return Array.from(
            scope.querySelectorAll(SETTINGS_ROW_SELECTOR)
        ).filter(isAAORow);
    }

    function findSettingsAAOContainer() {
        const rows = getSettingsAAORows();

        return rows.length > 0 ? rows[0].parentElement : null;
    }

    function findSettingsAAOContainers() {
        const rows = getSettingsAAORows();
        const containers = new Set();

        for (const row of rows) {
            if (row.parentElement) {
                containers.add(row.parentElement);
            }
        }

        return Array.from(containers);
    }

    function findSettingsDialog() {
        const dialogs = Array.from(
            document.querySelectorAll(SETTINGS_DIALOG_SELECTOR)
        );

        return dialogs.find(dialog => {
            const title = dialog.querySelector(
                '[data-slot="sheet-title"]'
            );

            return !!title &&
                elementText(title) === 'einstellungen';
        }) || null;
    }

    /* -----------------------------------------------------
       Anker für das Kategorien-Panel.

       Die native AAO-Liste existiert nur, wenn mindestens
       eine AAO angelegt wurde. In einem neuen Spiel
       rendert das Spiel stattdessen nur den Button
       „Neue AAO anlegen" und die sortierbare Liste fehlt
       komplett. Der Abschnitt mit der Überschrift
       „Alarm- und Ausrückeordnung" existiert dagegen
       immer und taugt daher als stabiler Anker.
       ----------------------------------------------------- */

    function findSettingsAAOSection() {
        const dialog = findSettingsDialog();

        if (!dialog) {
            return null;
        }

        const heading = Array.from(
            dialog.querySelectorAll('h3')
        ).find(h3 => {
            return h3.textContent.trim() ===
                'Alarm- und Ausrückeordnung';
        });

        if (!heading) {
            return null;
        }

        return heading.closest('div.space-y-4') || null;
    }

    function findDispatchDialog() {
        const dialogs = Array.from(
            document.querySelectorAll(SETTINGS_DIALOG_SELECTOR)
        );

        return dialogs.find(dialog => {
            return Array.from(dialog.querySelectorAll('h2')).some(h2 => {
                return h2.textContent.trim() ===
                    'Fahrzeuge alarmieren' ||
                    h2.textContent.includes('Fahrzeuge alarmieren');
            });
        }) || null;
    }

    function getDispatchSearchInput(dialog) {
        if (!dialog) {
            return null;
        }

        return dialog.querySelector(
            'input[placeholder="AAO suchen..."]'
        ) || dialog.querySelector('input[placeholder*="suchen" i]');
    }

    function findDispatchLists(dialog) {
        if (!dialog) {
            return [];
        }

        const searchInput = getDispatchSearchInput(dialog);

        /* Kein Suchfeld ist kein harter Abbruch mehr. */
        if (dialog.querySelector(`#${AAO_DISPATCH_PANEL_ID}`)) {
            /* ignore */
        }

        const candidates = Array.from(
            dialog.querySelectorAll('div.space-y-2')
        ).filter(container => {
            if (container.closest(`#${AAO_DISPATCH_PANEL_ID}`)) {
                return false;
            }

            return getDispatchCards(container).length > 0;
        });

        /* Nur innerste Container behalten. */
        return candidates.filter(container => {
            return !candidates.some(other => {
                return (
                    other !== container &&
                    container.contains(other) &&
                    getDispatchCards(other).length > 0
                );
            });
        });
    }

    function findDispatchList(dialog) {
        return findDispatchLists(dialog)[0] || null;
    }

    function hasAAOCards(dialog) {
        if (!dialog) {
            return false;
        }

        return findDispatchLists(dialog).some(container => {
            return getDispatchCards(container).some(card => {
                return !!card.querySelector(
                    DISPATCH_NAME_SELECTOR
                );
            });
        });
    }

    function isDispatchAAOModeEnabled(dialog) {
        if (!dialog) {
            return false;
        }

        return hasAAOCards(dialog);
    }
    function removeDispatchPanel(dialog, list) {
        const panel = dialog && dialog.querySelector(
            `#${AAO_DISPATCH_PANEL_ID}`
        );

        if (panel) {
            panel.remove();
        }

        /* Alle zuvor ausgeblendeten Container wieder einblenden,
           auch Container ohne AAO-Karten (Moduswechsel). */
        if (dialog) {
            dialog.querySelectorAll('*').forEach(element => {
                if (
                    element &&
                    element.style &&
                    element.style.display === 'none'
                ) {
                    element.style.display = '';
                }
            });

            dialog.querySelectorAll(
                'div.space-y-2, div.flex-1, div.overflow-y-auto'
            ).forEach(element => {
                if (element) {
                    element.style.display = '';
                }
            });
        }

        for (const candidate of findDispatchLists(dialog)) {
            candidate.style.display = '';
        }

        if (list) {
            list.style.display = '';
        }

        selectedAAOs.clear();
    }

    function getDispatchCards(container) {
        if (!container) {
            return [];
        }

        return Array.from(container.children).filter(child => {
            if (!child || child.nodeType !== 1) {
                return false;
            }

            if (
                child.closest(`#${AAO_DISPATCH_PANEL_ID}`) ||
                child.hasAttribute('data-afilia-aao-key')
            ) {
                return false;
            }

            return (
                child.matches(DISPATCH_CARD_SELECTOR) &&
                !!child.querySelector(DISPATCH_NAME_SELECTOR)
            );
        });
    }
    function discoverAAOs() {
        let changed = false;

        /* -----------------------------------------------------
           Settings AAOs
           ----------------------------------------------------- */

        const settingsRows = getSettingsAAORows();
        const settingsContainer = settingsRows.length > 0
            ? settingsRows[0].parentElement
            : null;

        if (settingsContainer) {
            const seenSettingsKeys = new Set();

            const rows = settingsRows;

            for (const row of rows) {
                const nameElement = row.querySelector(
                    SETTINGS_NAME_SELECTOR
                );

                if (!nameElement) {
                    continue;
                }

                const name = nameElement.textContent.trim();

                if (!name) {
                    continue;
                }

                const key = api.getAAOKey(name);
                seenSettingsKeys.add(key);

                const summaryElement = row.querySelector(
                    SETTINGS_SUMMARY_SELECTOR
                );

                const summary = summaryElement
                    ? summaryElement.textContent.trim()
                    : '';

                const existing = aaoCatalog.get(key);

                aaoCatalog.set(key, {
                    key,
                    name,
                    summary,
                    source: 'settings',
                    row
                });

                originalAAORows.set(key, row);

                if (
                    !existing ||
                    existing.name !== name ||
                    existing.summary !== summary
                ) {
                    changed = true;
                }
            }

            /* -----------------------------------------------------
               Eintraege entfernen, die nicht mehr in der Liste
               stehen. Die Zuordnung bleibt erhalten: sie ist der
               Wunsch des Spielers und nicht ableitbar aus dem,
               was das Spiel gerade anzeigt. Waere die Liste
               wegen einer Suche nur teilweise gefuellt, ginge
               sonst die Zuordnung einer gesuchten AAO verloren.
               ----------------------------------------------------- */

            for (const [key, aao] of aaoCatalog) {
                if (
                    aao.source === 'settings' &&
                    !seenSettingsKeys.has(key)
                ) {
                    aaoCatalog.delete(key);
                    originalAAORows.delete(key);
                    selectedAAOs.delete(key);

                    changed = true;
                }
            }
        }

        /* -----------------------------------------------------
           Kein Container gefunden heisst nicht, dass es keine
           AAO gibt: der Dialog kann geschlossen sein, ein
           anderer Reiter kann den Inhalt abgebaut haben, oder das
           Spiel baut die Liste gerade neu auf. Der Katalog
           bleibt deshalb unangetastet. Vorher wurde er hier
           geleert, und beim Wechsel auf eine einzige AAO – wo
           das Spiel eine Zeile ohne data-slot rendert – riss das
           jede Zuordnung mit.

           Eine wirklich geloeschte AAO verschwindet beim
           naechsten Lesen der Liste von selbst aus dem Katalog.
           ----------------------------------------------------- */

        /* -----------------------------------------------------
           Dispatch AAOs
           ----------------------------------------------------- */

        const dispatchDialog = findDispatchDialog();

        if (dispatchDialog && isDispatchAAOModeEnabled(dispatchDialog)) {
            const list = findDispatchList(dispatchDialog);

            if (list) {
                const cards = getDispatchCards(list);

                for (const card of cards) {
                    const nameElement = card.querySelector(
                        DISPATCH_NAME_SELECTOR
                    );

                    if (!nameElement) {
                        continue;
                    }

                    const name = nameElement.textContent.trim();

                    if (!name) {
                        continue;
                    }

                    const key = api.getAAOKey(name);

                    const summaryElement = card.querySelector(
                        DISPATCH_SUMMARY_SELECTOR
                    );

                    const summary = summaryElement
                        ? summaryElement.textContent.trim()
                        : '';

                    const existing = aaoCatalog.get(key);

                    aaoCatalog.set(key, {
                        key,
                        name,
                        summary,
                        source: 'dispatch',
                        row: card
                    });

                    originalAAORows.set(key, card);

                    if (
                        !existing ||
                        existing.name !== name ||
                        existing.summary !== summary
                    ) {
                        changed = true;
                    }
                }
            }
        }

        return changed;
    }

    /* =========================================================
       Dispatch selection
       ========================================================= */

    function isAAOSelected(key) {
        return selectedAAOs.has(key);
    }

    function setSelectedVisual(element, selected) {
        if (!element) {
            return;
        }

        const icon = element.querySelector('.afilia-aao-icon');

        const iconElement = element.querySelector('.afilia-aao-icon i');

        const name = element.querySelector('.afilia-aao-name');

        if (selected) {
            element.classList.add('afilia-aao-selected');

            element.setAttribute('aria-pressed', 'true');

            element.style.borderColor = '#ef4444';

            element.style.backgroundColor = '#fef2f2';

            element.style.boxShadow =
                '0 1px 2px rgba(239,68,68,0.12), 0 8px 20px -6px rgba(239,68,68,0.25)';

            if (icon) {
                icon.style.backgroundColor = '#fee2e2';
            }

            if (iconElement) {
                iconElement.style.color = '#ef4444';
            }

            if (name) {
                name.style.color = '#dc2626';
            }
        } else {
            element.classList.remove('afilia-aao-selected');

            element.setAttribute('aria-pressed', 'false');

            element.style.borderColor = '#e5e7eb';

            element.style.backgroundColor = '#ffffff';

            element.style.boxShadow =
                '0 1px 2px rgba(16,24,40,0.04), 0 8px 20px -6px rgba(16,24,40,0.16)';

            if (icon) {
                icon.style.backgroundColor = '#eff6ff';
            }

            if (iconElement) {
                iconElement.style.color = '#3b82f6';
            }

            if (name) {
                name.style.color = '#111827';
            }
        }
    }

    /* =========================================================
       Trigger native AAO
       ========================================================= */

    function triggerOriginalAAO(key) {
        let original = originalAAORows.get(key);

        /* -----------------------------------------------------
           Try current dispatch dialog first
           ----------------------------------------------------- */

        const dispatchDialog = findDispatchDialog();

        if (dispatchDialog) {
            const list = findDispatchList(dispatchDialog);

            if (list) {
                const cards = getDispatchCards(list);

                for (const card of cards) {
                    const nameElement = card.querySelector(
                        DISPATCH_NAME_SELECTOR
                    );

                    if (!nameElement) {
                        continue;
                    }

                    const name = nameElement.textContent.trim();

                    if (api.getAAOKey(name) === key) {
                        original = card;

                        originalAAORows.set(key, card);

                        break;
                    }
                }
            }
        }

        /* -----------------------------------------------------
           Fall back to settings AAO
           ----------------------------------------------------- */

        if (!original || !original.isConnected) {
            for (const row of getSettingsAAORows()) {
                const nameElement = row.querySelector(
                    SETTINGS_NAME_SELECTOR
                );

                if (!nameElement) {
                    continue;
                }

                if (
                    api.getAAOKey(
                        nameElement.textContent.trim()
                    ) === key
                ) {
                    original = row;

                    originalAAORows.set(key, row);

                    break;
                }
            }
        }

        /* -----------------------------------------------------
           Click native AAO
           ----------------------------------------------------- */

        if (original && typeof original.click === 'function') {
            original.click();

            return true;
        }

        console.warn(
            '[Afilia Toolbox] Could not find original AAO:',
            key
        );

        return false;
    }

    function toggleAAOSelection(key) {
        const currentlySelected = selectedAAOs.has(key);

        if (currentlySelected) {
            selectedAAOs.delete(key);
        } else {
            selectedAAOs.add(key);
        }

        updateAllDispatchItems();

        triggerOriginalAAO(key);

        setTimeout(() => {
            updateAllDispatchItems();
        }, 50);

        setTimeout(() => {
            updateAllDispatchItems();
        }, 150);

        setTimeout(() => {
            updateAllDispatchItems();
        }, 300);
    }

    /* =========================================================
       Dispatch category UI
       ========================================================= */

    function sortAAOs(aaos, order) {
        const ordering = Array.isArray(order) ? order : [];

        return aaos.slice().sort((left, right) => {
            const leftIndex = ordering.indexOf(left.key);
            const rightIndex = ordering.indexOf(right.key);

            const leftKnown = leftIndex !== -1;
            const rightKnown = rightIndex !== -1;

            if (leftKnown && rightKnown) {
                return leftIndex - rightIndex;
            }

            if (leftKnown) {
                return -1;
            }

            if (rightKnown) {
                return 1;
            }

            return 0;
        });
    }

    function syncAAOOrders() {
        let changed = false;

        for (const category of categories) {
            if (!Array.isArray(category.aaoOrder)) {
                category.aaoOrder = [];

                for (const key of aaoCatalog.keys()) {
                    if (assignments[key] === category.id) {
                        category.aaoOrder.push(key);
                    }
                }

                changed = true;
            } else {
                for (const key of aaoCatalog.keys()) {
                    if (
                        assignments[key] === category.id &&
                        !category.aaoOrder.includes(key)
                    ) {
                        category.aaoOrder.push(key);
                        changed = true;
                    }
                }
            }
        }

        if (!Array.isArray(uncategorizedAAOOrder)) {
            uncategorizedAAOOrder = [];
            changed = true;
        }

        for (const key of aaoCatalog.keys()) {
            if (
                !assignments[key] &&
                !uncategorizedAAOOrder.includes(key)
            ) {
                uncategorizedAAOOrder.push(key);
                changed = true;
            }
        }

        return changed;
    }

    function ensureAAOOrdersSynced() {
        if (!syncAAOOrders()) {
            return;
        }

        saveCategories().catch(console.error);
        saveUncategorizedAAOOrder().catch(console.error);
    }

    async function moveAAOBefore(sourceKey, targetKey) {
        if (
            !sourceKey ||
            !targetKey ||
            sourceKey === targetKey
        ) {
            return;
        }

        const sourceCategory = getCategoryForAAO(sourceKey);
        const targetCategory = getCategoryForAAO(targetKey);

        const sourceGroup = sourceCategory
            ? sourceCategory.id
            : '';

        const targetGroup = targetCategory
            ? targetCategory.id
            : '';

        if (sourceGroup !== targetGroup) {
            return;
        }

        let order;

        if (sourceGroup) {
            const category = findCategory(sourceGroup);

            if (!category) {
                return;
            }

            if (!Array.isArray(category.aaoOrder)) {
                category.aaoOrder = [];
            }

            order = category.aaoOrder;
        } else {
            order = uncategorizedAAOOrder;
        }

        const sourceIndex = order.indexOf(sourceKey);

        if (sourceIndex >= 0) {
            order.splice(sourceIndex, 1);
        }

        const adjustedTargetIndex = order.indexOf(targetKey);

        if (adjustedTargetIndex >= 0) {
            order.splice(adjustedTargetIndex, 0, sourceKey);
        } else {
            order.push(sourceKey);
        }

        await Promise.all([
            saveCategories(),
            saveUncategorizedAAOOrder()
        ]);

        renderSettingsPanel();
        renderDispatchPanel();
    }

    function getAAOsForCategory(categoryID) {
        const category = findCategory(categoryID);

        return sortAAOs(
            Array.from(aaoCatalog.values()).filter(aao => {
                return assignments[aao.key] === categoryID;
            }),
            category ? category.aaoOrder : []
        );
    }

    function getUncategorizedAAOs() {
        return sortAAOs(
            Array.from(aaoCatalog.values()).filter(aao => {
                return !getCategoryForAAO(aao.key);
            }),
            uncategorizedAAOOrder
        );
    }

    function createDispatchAAOElement(aao) {
        const selected = isAAOSelected(aao.key);

        const element = document.createElement('div');

        element.className =
            'afilia-aao-dispatch-item flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all';

        element.setAttribute('data-afilia-aao-key', aao.key);

        element.setAttribute('role', 'button');

        element.setAttribute('tabindex', '0');

        element.setAttribute(
            'aria-pressed',
            selected ? 'true' : 'false'
        );

        element.title = `AAO auswählen: ${aao.name}`;

        element.innerHTML = `
            <div
                class="afilia-aao-icon w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style="background:${selected ? '#fee2e2' : '#eff6ff'}"
            >
                <i
                    class="fa-solid text-sm fa-shuffle"
                    style="color:${selected ? '#ef4444' : '#3b82f6'}"
                ></i>
            </div>

            <div class="flex-1 min-w-0">
                <div
                    class="afilia-aao-name font-semibold text-sm"
                    style="color:${selected ? '#dc2626' : '#111827'}"
                >
                    ${api.escapeHTML(aao.name)}
                </div>

                <div
                    class="text-xs text-gray-500 font-mono truncate"
                >
                    ${api.escapeHTML(aao.summary)}
                </div>
            </div>
        `;

        element.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();

            toggleAAOSelection(aao.key);
        });

        element.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.stopPropagation();

                toggleAAOSelection(aao.key);
            }
        });

        setSelectedVisual(element, selected);

        return element;
    }

    function renderDispatchPanel() {
        const dialog = findDispatchDialog();

        if (!dialog) {
            return;
        }

        if (!isDispatchAAOModeEnabled(dialog)) {
            removeDispatchPanel(
                dialog,
                findDispatchList(dialog)
            );

            return;
        }

        const lists = findDispatchLists(dialog);
        const list = lists[0] || null;

        if (!list) {
            return;
        }

        ensureAAOOrdersSynced();

        let panel = dialog.querySelector(
            `#${AAO_DISPATCH_PANEL_ID}`
        );

        if (!panel) {
            panel = document.createElement('div');

            panel.id = AAO_DISPATCH_PANEL_ID;

            panel.className = 'afilia-dispatch-panel';

            list.parentElement.insertBefore(panel, list);
        }

        for (const nativeList of lists) {
            nativeList.style.display = 'none';
        }

        panel.innerHTML = '';

        const search = dispatchSearchValue.trim().toLowerCase();

        const originalCatalog = Array.from(aaoCatalog.values());

        /* -----------------------------------------------------
           Categorized AAOs
           ----------------------------------------------------- */

        for (const category of categories) {
            const items = getAAOsForCategory(category.id).filter(aao => {
                if (!search) {
                    return true;
                }

                return (
                    aao.name.toLowerCase().includes(search) ||
                    aao.summary.toLowerCase().includes(search)
                );
            });

            if (items.length === 0) {
                continue;
            }

            const wrapper = document.createElement('div');

            wrapper.className = 'afilia-dispatch-category';

            const header = document.createElement('button');

            header.type = 'button';

            header.className = 'afilia-dispatch-category-header';

            const collapsed = alwaysCollapseCategories
                ? true
                : !!category.collapsed;

            header.innerHTML = `
                <span class="afilia-dispatch-category-arrow">
                    ${collapsed ? '▶' : '▼'}
                </span>

                <span class="afilia-dispatch-category-name">
                    ${api.escapeHTML(category.name)}
                </span>

                <span class="afilia-dispatch-category-count">
                    ${items.length}
                </span>
            `;

            const content = document.createElement('div');

            content.className = 'afilia-dispatch-category-content';

            if (collapsed) {
                content.style.display = 'none';
            }

            for (const aao of items) {
                content.appendChild(createDispatchAAOElement(aao));
            }

            header.addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();

                if (alwaysCollapseCategories) {
                    return;
                }

                category.collapsed = !category.collapsed;

                saveCategories().catch(console.error);

                renderDispatchPanel();
            });

            wrapper.appendChild(header);
            wrapper.appendChild(content);

            panel.appendChild(wrapper);
        }

        /* -----------------------------------------------------
           Uncategorized
           ----------------------------------------------------- */

        const uncategorized = sortAAOs(
            originalCatalog.filter(aao => {
                return !getCategoryForAAO(aao.key);
            }).filter(aao => {
                if (!search) {
                    return true;
                }

                return (
                    aao.name.toLowerCase().includes(search) ||
                    aao.summary.toLowerCase().includes(search)
                );
            }),
            uncategorizedAAOOrder
        );

        if (uncategorized.length > 0) {
            const wrapper = document.createElement('div');

            wrapper.className = 'afilia-dispatch-category';

            const header = document.createElement('div');

            header.className =
                'afilia-dispatch-category-header afilia-dispatch-uncategorized';

            header.innerHTML = `
                <span class="afilia-dispatch-category-arrow">
                    ▼
                </span>

                <span class="afilia-dispatch-category-name">
                    Nicht zugeordnet
                </span>

                <span class="afilia-dispatch-category-count">
                    ${uncategorized.length}
                </span>
            `;

            const content = document.createElement('div');

            content.className = 'afilia-dispatch-category-content';

            for (const aao of uncategorized) {
                content.appendChild(createDispatchAAOElement(aao));
            }

            wrapper.appendChild(header);
            wrapper.appendChild(content);

            panel.appendChild(wrapper);
        }

        updateAllDispatchItems();
    }

    function updateAllDispatchItems() {
        const panel = document.querySelector(
            `#${AAO_DISPATCH_PANEL_ID}`
        );

        if (!panel) {
            return;
        }

        panel.querySelectorAll('[data-afilia-aao-key]')
            .forEach(element => {
                const key = element.getAttribute('data-afilia-aao-key');

                if (!key) {
                    return;
                }

                setSelectedVisual(element, selectedAAOs.has(key));
            });
    }

    /* =========================================================
       Settings UI
       ========================================================= */

    function createSettingsPanel() {
        const panel = document.createElement('div');

        panel.id = AAO_SETTINGS_PANEL_ID;

        return panel;
    }

    function renderSettingsPanel() {
        const section = findSettingsAAOSection();

        if (!section) {
            return;
        }

        const containers = findSettingsAAOContainers();

        /* -----------------------------------------------------
           Das Panel gehoert als Geschwister direkt unter den
           Abschnitt, nie in die native Liste hinein. Der Abschnitt
           ist der Knoten, der im Spiel stabil bleibt; die Liste
           darunter wird beim Aendern neu aufgebaut. Laege das
           Panel in der Liste, wuerde es bei jedem Neuaufbau mit
           verschwinden – und waere beim Ausblenden der Liste
           selbst unsichtbar.
           ----------------------------------------------------- */

        let panel = document.querySelector(
            `#${AAO_SETTINGS_PANEL_ID}`
        );

        if (!panel || panel.parentElement !== section) {
            panel?.remove();

            panel = createSettingsPanel();

            section.appendChild(panel);
        }

        for (const container of containers) {
            if (container) {
                container.style.display = 'none';
            }
        }

        ensureAAOOrdersSynced();

        panel.innerHTML = '';

        const header = document.createElement('div');

        header.className = 'afilia-settings-header';

        header.innerHTML = `
            <div>
                <div class="afilia-settings-title">
                    AAO Kategorien
                </div>

                <div class="afilia-settings-subtitle">
                    Ordne jede AAO einer Kategorie zu.
                </div>
            </div>

            <div class="afilia-settings-actions">
                <label class="afilia-settings-option">
                    <input
                        type="checkbox"
                        class="afilia-settings-always-collapse"
                        ${alwaysCollapseCategories ? 'checked' : ''}
                    >
                    <span>Kategorien immer eingeklappt</span>
                </label>

                <button
                    type="button"
                    class="afilia-add-category"
                >
                    + Kategorie
                </button>
            </div>
        `;

        panel.appendChild(header);

        header.querySelector('.afilia-settings-always-collapse')
            .addEventListener('change', async event => {
                alwaysCollapseCategories = !!event.target.checked;

                await saveAlwaysCollapseCategories();

                renderSettingsPanel();
                renderDispatchPanel();
            });

        header.querySelector('.afilia-add-category')
            .addEventListener('click', async event => {
                event.preventDefault();
                event.stopPropagation();

                const name = prompt('Name der neuen Kategorie:');

                if (!name || !name.trim()) {
                    return;
                }

                categories.push({
                    id: api.createID('category'),
                    name: name.trim(),
                    collapsed: false
                });

                await saveCategories();

                renderSettingsPanel();
                renderDispatchPanel();
            });

        /* -----------------------------------------------------
           Empty hint
           ----------------------------------------------------- */

        if (aaoCatalog.size === 0) {
            const hint = document.createElement('div');

            hint.className = 'afilia-settings-empty-hint';

            hint.textContent =
                'Noch keine AAO angelegt. Lege oben eine AAO an, ' +
                'um sie hier einer Kategorie zuzuordnen.';

            panel.appendChild(hint);
        }

        /* -----------------------------------------------------
           Categories
           ----------------------------------------------------- */

        for (const category of categories) {
            const section = document.createElement('div');

            section.className = 'afilia-settings-category';

            section.dataset.categoryID = category.id;

            const categoryHeader = document.createElement('div');

            categoryHeader.className = 'afilia-settings-category-header';

            const collapsed = alwaysCollapseCategories
                ? true
                : !!category.collapsed;

            categoryHeader.innerHTML = `
                <span
                    class="afilia-category-drag-handle"
                    draggable="true"
                    title="Kategorie verschieben"
                    aria-label="Kategorie verschieben"
                >
                    ⋮⋮
                </span>

                <button
                    type="button"
                    class="afilia-category-collapse"
                >
                    ${collapsed ? '▶' : '▼'}
                </button>

                <span class="afilia-category-name">
                    ${api.escapeHTML(category.name)}
                </span>

                <span class="afilia-category-actions">
                    <button
                        type="button"
                        class="afilia-category-rename"
                        title="Kategorie umbenennen"
                    >
                        ✎
                    </button>

                    <button
                        type="button"
                        class="afilia-category-delete"
                        title="Kategorie löschen"
                    >
                        ×
                    </button>
                </span>
            `;

            section.appendChild(categoryHeader);

            const dragHandle = categoryHeader.querySelector(
                '.afilia-category-drag-handle'
            );

            dragHandle.addEventListener('dragstart', event => {
                draggedCategoryID = category.id;
                section.classList.add('afilia-category-dragging');

                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', category.id);
            });

            dragHandle.addEventListener('dragend', () => {
                draggedCategoryID = null;

                document.querySelectorAll(
                    '.afilia-category-dragging, .afilia-category-drop-target'
                ).forEach(element => {
                    element.classList.remove(
                        'afilia-category-dragging',
                        'afilia-category-drop-target'
                    );
                });
            });

            section.addEventListener('dragover', event => {
                if (
                    !draggedCategoryID ||
                    draggedCategoryID === category.id
                ) {
                    return;
                }

                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';

                section.classList.add('afilia-category-drop-target');
            });

            section.addEventListener('dragleave', event => {
                if (
                    event.relatedTarget &&
                    section.contains(event.relatedTarget)
                ) {
                    return;
                }

                section.classList.remove('afilia-category-drop-target');
            });

            section.addEventListener('drop', async event => {
                event.preventDefault();

                const sourceCategoryID =
                    event.dataTransfer.getData('text/plain') ||
                    draggedCategoryID;

                section.classList.remove('afilia-category-drop-target');

                if (
                    !sourceCategoryID ||
                    sourceCategoryID === category.id
                ) {
                    return;
                }

                await moveCategoryBefore(sourceCategoryID, category.id);
            });

            const content = document.createElement('div');

            content.className = 'afilia-settings-category-content';

            if (category.collapsed) {
                content.style.display = 'none';
            }

            const aaos = sortAAOs(
                Array.from(aaoCatalog.values()).filter(aao => {
                    return assignments[aao.key] === category.id;
                }),
                category.aaoOrder
            );

            for (const aao of aaos) {
                content.appendChild(createSettingsAAORow(aao));
            }

            /* -------------------------------------------------
               Collapse
               ------------------------------------------------- */

            categoryHeader.querySelector('.afilia-category-collapse')
                .addEventListener('click', async event => {
                    event.preventDefault();
                    event.stopPropagation();

                    category.collapsed = !category.collapsed;

                    await saveCategories();

                    renderSettingsPanel();
                    renderDispatchPanel();
                });

            /* -------------------------------------------------
               Rename
               ------------------------------------------------- */

            categoryHeader.querySelector('.afilia-category-rename')
                .addEventListener('click', async event => {
                    event.preventDefault();
                    event.stopPropagation();

                    const newName = prompt(
                        'Neuer Kategoriename:',
                        category.name
                    );

                    if (!newName || !newName.trim()) {
                        return;
                    }

                    category.name = newName.trim();

                    await saveCategories();

                    renderSettingsPanel();
                    renderDispatchPanel();
                });

            /* -------------------------------------------------
               Delete
               ------------------------------------------------- */

            categoryHeader.querySelector('.afilia-category-delete')
                .addEventListener('click', async event => {
                    event.preventDefault();
                    event.stopPropagation();

                    const usedBy = Object.values(assignments).filter(
                        id => id === category.id
                    ).length;

                    const message =
                        usedBy > 0
                            ? `Die Kategorie "${category.name}" enthält ${usedBy} AAO(s).\n\nDiese AAOs werden anschließend nicht zugeordnet sein.\n\nKategorie löschen?`
                            : `Kategorie "${category.name}" löschen?`;

                    if (!confirm(message)) {
                        return;
                    }

                    for (const key of Object.keys(assignments)) {
                        if (assignments[key] === category.id) {
                            delete assignments[key];
                        }
                    }

                    categories = categories.filter(
                        item => item.id !== category.id
                    );

                    await saveCategories();
                    await saveAssignments();

                    renderSettingsPanel();
                    renderDispatchPanel();
                });

            section.appendChild(content);
            panel.appendChild(section);
        }

        /* -----------------------------------------------------
           Uncategorized
           ----------------------------------------------------- */

        const uncategorized = getUncategorizedAAOs();

        if (uncategorized.length > 0) {
            const section = document.createElement('div');

            section.className =
                'afilia-settings-category afilia-uncategorized';

            const headerElement = document.createElement('div');

            headerElement.className = 'afilia-settings-category-header';

            headerElement.innerHTML = `
                <div>
                    <div class="afilia-category-name">
                        Nicht zugeordnet
                    </div>

                    <div class="afilia-settings-subtitle">
                        ${uncategorized.length} AAO(s)
                    </div>
                </div>
            `;

            section.appendChild(headerElement);

            const content = document.createElement('div');

            content.className = 'afilia-settings-category-content';

            for (const aao of uncategorized) {
                content.appendChild(createSettingsAAORow(aao));
            }

            section.appendChild(content);

            panel.appendChild(section);
        }
    }

    function createSettingsAAORow(aao) {
        const row = document.createElement('div');

        row.className = 'afilia-settings-aao-row';

        const currentCategory = getCategoryForAAO(aao.key);

        row.innerHTML = `
            <span
                class="afilia-aao-drag-handle"
                draggable="true"
                title="AAO verschieben"
                aria-label="AAO verschieben"
            >
                ⋮⋮
            </span>

            <div class="afilia-settings-aao-info">
                <div class="afilia-settings-aao-name">
                    ${api.escapeHTML(aao.name)}
                </div>

                <div class="afilia-settings-aao-summary">
                    ${api.escapeHTML(aao.summary)}
                </div>
            </div>

            <select class="afilia-settings-aao-select">
                <option value="">
                    Nicht zugeordnet
                </option>

                ${categories.map(category => `
                    <option
                        value="${api.escapeHTML(category.id)}"
                        ${
                            currentCategory &&
                            currentCategory.id === category.id
                                ? 'selected'
                                : ''
                        }
                    >
                        ${api.escapeHTML(category.name)}
                    </option>
                `).join('')}
            </select>

            <button
                type="button"
                class="afilia-settings-edit"
                title="AAO bearbeiten"
            >
                ✎
            </button>

            <button
                type="button"
                class="afilia-settings-delete"
                title="AAO löschen"
            >
                ×
            </button>
        `;

        const dragHandle = row.querySelector('.afilia-aao-drag-handle');

        dragHandle.addEventListener('dragstart', event => {
            draggedAAOKey = aao.key;
            row.classList.add('afilia-aao-dragging');

            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', aao.key);
        });

        dragHandle.addEventListener('dragend', () => {
            draggedAAOKey = null;

            document.querySelectorAll(
                '.afilia-aao-dragging, .afilia-aao-drop-target'
            ).forEach(element => {
                element.classList.remove(
                    'afilia-aao-dragging',
                    'afilia-aao-drop-target'
                );
            });
        });

        row.addEventListener('dragover', event => {
            if (!draggedAAOKey || draggedAAOKey === aao.key) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
            event.dataTransfer.dropEffect = 'move';

            row.classList.add('afilia-aao-drop-target');
        });

        row.addEventListener('dragleave', event => {
            if (
                event.relatedTarget &&
                row.contains(event.relatedTarget)
            ) {
                return;
            }

            row.classList.remove('afilia-aao-drop-target');
        });

        row.addEventListener('drop', async event => {
            event.preventDefault();
            event.stopPropagation();

            row.classList.remove('afilia-aao-drop-target');

            const sourceKey =
                event.dataTransfer.getData('text/plain') ||
                draggedAAOKey;

            if (!sourceKey || sourceKey === aao.key) {
                return;
            }

            await moveAAOBefore(sourceKey, aao.key);
        });

        const select = row.querySelector('.afilia-settings-aao-select');

        select.addEventListener('change', async event => {
            event.preventDefault();
            event.stopPropagation();

            const value = select.value;

            if (value) {
                assignments[aao.key] = value;
            } else {
                delete assignments[aao.key];
            }

            await saveAssignments();

            renderSettingsPanel();
            renderDispatchPanel();
        });

        row.querySelector('.afilia-settings-edit')
            .addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();

                const original = originalAAORows.get(aao.key);

                if (!original) {
                    return;
                }

                const editButton = Array.from(
                    original.querySelectorAll('button')
                ).find(button => {
                    const svg = button.querySelector('svg');

                    return (
                        svg &&
                        (
                            svg.classList.contains('lucide-pencil') ||
                            svg.getAttribute('class')?.includes('pencil')
                        )
                    );
                });

                if (editButton) {
                    editButton.click();
                }
            });

        row.querySelector('.afilia-settings-delete')
            .addEventListener('click', event => {
                event.preventDefault();
                event.stopPropagation();

                const original = originalAAORows.get(aao.key);

                if (!original) {
                    return;
                }

                const deleteButton = Array.from(
                    original.querySelectorAll('button')
                ).find(button => {
                    const svg = button.querySelector('svg');

                    const svgClass =
                        svg?.getAttribute('class') || '';

                    return (
                        svgClass.includes('trash') ||
                        /löschen|loeschen|delete/i.test(
                            button.textContent || ''
                        ) ||
                        /löschen|loeschen|delete/i.test(
                            button.getAttribute('title') || ''
                        )
                    );
                });

                if (deleteButton) {
                    deleteButton.click();
                }
            });

        return row;
    }

    /* =========================================================
       Search synchronization
       ========================================================= */

    function hookDispatchSearch(dialog) {
        const input = getDispatchSearchInput(dialog);

        if (!input) {
            return;
        }

        if (input.dataset.afiliaSearchHooked === 'true') {
            return;
        }

        input.dataset.afiliaSearchHooked = 'true';

        input.addEventListener('input', () => {
            dispatchSearchValue = input.value || '';

            renderDispatchPanel();
        });
    }

    /* =========================================================
       Applet lifecycle
       ========================================================= */

    async function init(context) {
        api = context;

        await loadData();

        injectStyles();

        window.__afiliaAAODiag = {
            dump: () => {
                const settingsDialog = findSettingsDialog();
                const settingsSection = findSettingsAAOSection();
                const settingsRows = getSettingsAAORows();
                const dispatchDialog = findDispatchDialog();
                const dispatchLists = dispatchDialog
                    ? findDispatchLists(dispatchDialog)
                    : [];
                const dispatchCards = dispatchLists.reduce(
                    (total, list) => total + getDispatchCards(list).length,
                    0
                );

                console.group('[Afilia AAO Diagnostics]');
                console.log('settingsDialog:', settingsDialog);
                console.log('settingsSection:', settingsSection);
                console.log('settingsRows:', settingsRows.length, settingsRows);
                console.log('dispatchDialog:', dispatchDialog);
                console.log('dispatchLists:', dispatchLists.length, dispatchLists);
                console.log('dispatchCards:', dispatchCards);
                console.log('catalogSize:', aaoCatalog.size);
                console.log('categories:', categories);
                console.log('assignments:', assignments);
                console.groupEnd();

                return {
                    settingsDialog,
                    settingsSection,
                    settingsRows,
                    dispatchDialog,
                    dispatchLists,
                    dispatchCards
                };
            }
        };

        aaoLog('initialized');
    }

    function onScan() {
        const catalogChanged = discoverAAOs();

        if (DEBUG) {
            const settingsSection = findSettingsAAOSection();
            const dispatchDialog = findDispatchDialog();

            if (!settingsSection && !dispatchDialog) {
                /* nur selten loggen */
                if (!window.__afiliaAAODebugLogged) {
                    window.__afiliaAAODebugLogged = true;
                    console.info(
                        '[Afilia AAO] No settings/dispatch dialog found. Run window.__afiliaAAODiag.dump() in the console and paste the output.'
                    );
                }
            }
        }

        /* -----------------------------------------------------
           Settings
           ----------------------------------------------------- */

        const settingsSection = findSettingsAAOSection();

        if (settingsSection) {
            if (
                settingsSection !== lastSettingsSection ||
                !document.querySelector(
                    `#${AAO_SETTINGS_PANEL_ID}`
                ) ||
                catalogChanged
            ) {
                lastSettingsSection = settingsSection;

                renderSettingsPanel();
            }
        } else {
            lastSettingsSection = null;

            document.querySelector(
                `#${AAO_SETTINGS_PANEL_ID}`
            )?.remove();
        }

        /* -----------------------------------------------------
           Dispatch
           ----------------------------------------------------- */

        const dispatchDialog = findDispatchDialog();

        if (dispatchDialog) {
            hookDispatchSearch(dispatchDialog);

            if (!isDispatchAAOModeEnabled(dispatchDialog)) {
                removeDispatchPanel(
                    dispatchDialog,
                    findDispatchList(dispatchDialog)
                );

                lastDispatchContainer = dispatchDialog;

                return;
            }

            const list = findDispatchList(dispatchDialog);

            if (!list) {
                return;
            }

            if (
                dispatchDialog !== lastDispatchContainer ||
                !document.querySelector(
                    `#${AAO_DISPATCH_PANEL_ID}`
                ) ||
                catalogChanged
            ) {
                lastDispatchContainer = dispatchDialog;

                renderDispatchPanel();
            } else {
                updateAllDispatchItems();
            }
        } else {
            if (lastDispatchContainer) {
                selectedAAOs.clear();
            }

            lastDispatchContainer = null;
        }
    }

    function dispose() {
        document.querySelector(
            `#${AAO_SETTINGS_PANEL_ID}`
        )?.remove();

        const settingsContainer = findSettingsAAOContainer();

        if (settingsContainer) {
            settingsContainer.style.display = '';
        }

        const dispatchDialog = findDispatchDialog();

        removeDispatchPanel(
            dispatchDialog,
            dispatchDialog ? findDispatchList(dispatchDialog) : null
        );

        document.querySelector(
            `#${AAO_DISPATCH_PANEL_ID}`
        )?.remove();

        document.getElementById(STYLES_ID)?.remove();

        selectedAAOs.clear();
        aaoCatalog.clear();
        originalAAORows.clear();

        categories = [];
        assignments = {};

        lastDispatchContainer = null;
        lastSettingsSection = null;
        dispatchSearchValue = '';
        draggedCategoryID = null;
        draggedAAOKey = null;
        uncategorizedAAOOrder = [];

        api = null;
    }

    window.__AFILIA_APPLET_QUEUE__ =
        window.__AFILIA_APPLET_QUEUE__ || [];

    window.__AFILIA_APPLET_QUEUE__.push({
        id: 'aaoCategories',
        name: 'AAO-Kategorien',
        description:
            'Sortiert AAOs in eigene Kategorien und ersetzt die AAO-Auswahl im Alarmierungsfenster durch eine kategorisierte Ansicht.',
        version: '1.1.1',
        init,
        onScan,
        dispose
    });
})();