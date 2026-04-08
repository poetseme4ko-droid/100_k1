// ============================================================================
// SYNC BRIDGE — синхронизация «ведущий / экран» в Electron
// ============================================================================

import { GameContext } from './core/context.js';
import { DOM } from './core/dom.js';
import { stopTimer } from './utils/timer.js';
import { updateScoreDisplays } from './utils/ui.js';

export function getRole() {
    if (typeof window === 'undefined') return 'web';
    try {
        const p = new URLSearchParams(window.location.search);
        return p.get('role') || 'web';
    } catch {
        return 'web';
    }
}

export function isDisplayRole() {
    return getRole() === 'display';
}

export function isAdminElectron() {
    return getRole() === 'admin' && typeof window.electronGame !== 'undefined';
}

function deepClone(o) {
    return JSON.parse(JSON.stringify(o));
}

function stripTimer(temp) {
    const t = deepClone(temp);
    if (t.timer) {
        t.timer.intervalId = null;
    }
    return t;
}

export function captureUISnapshot() {
    const answers = [];
    document.querySelectorAll('#answers-column .answer-slot').forEach(slot => {
        const textEl = slot.querySelector('.answer-text');
        const pointsEl = slot.querySelector('.answer-points');
        answers.push({
            text: textEl?.textContent ?? '',
            points: pointsEl?.textContent ?? '',
            revealed: textEl?.classList.contains('revealed') ?? false
        });
    });

    const xFilled = [];
    document.querySelectorAll('.x-mark').forEach(img => {
        const src = img.getAttribute('src') || '';
        xFilled.push(src.includes('x_1'));
    });

    const p1Answers = [...document.querySelectorAll('#player1-column .p1-answer')].map(el => el.value);
    const p1Points = [...document.querySelectorAll('#player1-column .p1-points')].map(el => el.value);
    const p2Answers = [...document.querySelectorAll('#player2-column .p2-answer')].map(el => el.value);
    const p2Points = [...document.querySelectorAll('#player2-column .p2-points')].map(el => el.value);

    return {
        questionText: DOM.questionText?.textContent ?? '',
        regularLayoutDisplay: DOM.regularLayout?.style.display ?? '',
        bottomAreaDisplay: DOM.bottomArea?.style.display ?? '',
        superGameGridDisplay: DOM.superGameGrid?.style.display ?? '',
        player1ColumnDisplay: DOM.player1Column?.style.display ?? '',
        currentPointsLcd: DOM.currentPointsLcd?.textContent ?? '',
        team0Score: DOM.team0ScoreLcd?.textContent ?? '',
        team1Score: DOM.team1ScoreLcd?.textContent ?? '',
        team0Name: DOM.team0Name?.textContent ?? '',
        team1Name: DOM.team1Name?.textContent ?? '',
        team0RoundIcon: DOM.team0RoundIcon?.getAttribute('src') ?? '',
        team1RoundIcon: DOM.team1RoundIcon?.getAttribute('src') ?? '',
        timerWidgetDisplay: DOM.timerWidget?.style.display ?? '',
        timerSeconds: DOM.timerSeconds?.textContent ?? '',
        team0Active: DOM.team0Name?.classList.contains('active') ?? false,
        team1Active: DOM.team1Name?.classList.contains('active') ?? false,
        currentPointsLcdColor: DOM.currentPointsLcd?.style.color ?? '',
        winModalDisplay: DOM.winModal?.style.display ?? 'none',
        winMessage: DOM.winMessage?.textContent ?? '',
        answers,
        xFilled,
        superInputs: { p1Answers, p1Points, p2Answers, p2Points },
        p1Sum: document.getElementById('p1-sum')?.value ?? '0',
        p2Total: document.getElementById('p2-total')?.value ?? '0'
    };
}

export function applyUISnapshot(ui) {
    if (!ui || !DOM.questionText) return;

    DOM.questionText.textContent = ui.questionText;
    if (DOM.regularLayout) DOM.regularLayout.style.display = ui.regularLayoutDisplay || 'flex';
    if (DOM.bottomArea) DOM.bottomArea.style.display = ui.bottomAreaDisplay || 'flex';
    if (DOM.superGameGrid) DOM.superGameGrid.style.display = ui.superGameGridDisplay || 'none';
    if (DOM.player1Column) DOM.player1Column.style.display = ui.player1ColumnDisplay || 'flex';

    DOM.currentPointsLcd.textContent = ui.currentPointsLcd;
    if (ui.currentPointsLcdColor) DOM.currentPointsLcd.style.color = ui.currentPointsLcdColor;
    DOM.team0ScoreLcd.textContent = ui.team0Score;
    DOM.team1ScoreLcd.textContent = ui.team1Score;
    DOM.team0Name.textContent = ui.team0Name;
    DOM.team1Name.textContent = ui.team1Name;
    if (DOM.team0RoundIcon && ui.team0RoundIcon) DOM.team0RoundIcon.src = ui.team0RoundIcon;
    if (DOM.team1RoundIcon && ui.team1RoundIcon) DOM.team1RoundIcon.src = ui.team1RoundIcon;

    DOM.timerWidget.style.display = ui.timerWidgetDisplay || 'none';
    DOM.timerSeconds.textContent = ui.timerSeconds || '';

    DOM.team0Name.classList.toggle('active', !!ui.team0Active);
    DOM.team1Name.classList.toggle('active', !!ui.team1Active);

    const slots = document.querySelectorAll('#answers-column .answer-slot');
    (ui.answers || []).forEach((a, i) => {
        const slot = slots[i];
        if (!slot) return;
        const textEl = slot.querySelector('.answer-text');
        const pointsEl = slot.querySelector('.answer-points');
        if (textEl) {
            textEl.textContent = a.text || '';
            textEl.classList.toggle('revealed', !!a.revealed);
        }
        if (pointsEl) pointsEl.textContent = a.points || '';
    });

    const marks = document.querySelectorAll('.x-mark');
    (ui.xFilled || []).forEach((filled, i) => {
        const img = marks[i];
        if (!img) return;
        img.src = filled ? 'bmp/x_1.bmp' : 'bmp/x_0.bmp';
    });

    const si = ui.superInputs || {};
    const p1a = document.querySelectorAll('#player1-column .p1-answer');
    const p1p = document.querySelectorAll('#player1-column .p1-points');
    const p2a = document.querySelectorAll('#player2-column .p2-answer');
    const p2p = document.querySelectorAll('#player2-column .p2-points');
    (si.p1Answers || []).forEach((v, i) => { if (p1a[i]) p1a[i].value = v; });
    (si.p1Points || []).forEach((v, i) => { if (p1p[i]) p1p[i].value = v; });
    (si.p2Answers || []).forEach((v, i) => { if (p2a[i]) p2a[i].value = v; });
    (si.p2Points || []).forEach((v, i) => { if (p2p[i]) p2p[i].value = v; });

    const p1sumEl = document.getElementById('p1-sum');
    const p2totEl = document.getElementById('p2-total');
    if (p1sumEl && ui.p1Sum != null) p1sumEl.value = ui.p1Sum;
    if (p2totEl && ui.p2Total != null) p2totEl.value = ui.p2Total;

    if (DOM.winModal) {
        DOM.winModal.style.display = ui.winModalDisplay || 'none';
        if (DOM.winMessage && ui.winMessage) DOM.winMessage.textContent = ui.winMessage;
    }
}

export function buildFullSyncPayload() {
    return {
        config: deepClone(GameContext.config),
        questions: deepClone(GameContext.questions),
        persistent: deepClone(GameContext.persistent),
        temp: stripTimer(GameContext.temp),
        currentStateName: GameContext.currentState?.name || 'WaitingToStart',
        stateHistory: [...GameContext.stateHistory],
        dataLoaded: GameContext.dataLoaded,
        ui: captureUISnapshot()
    };
}

export function applyFullSync(data, stateManager) {
    stopTimer();

    Object.assign(GameContext.config, data.config);
    GameContext.questions = data.questions;
    Object.assign(GameContext.persistent, data.persistent);

    const mergedTemp = deepClone(data.temp);
    mergedTemp.timer = { active: false, remaining: 0, intervalId: null };
    GameContext.temp = { ...GameContext.temp, ...mergedTemp };

    GameContext.stateHistory = [...(data.stateHistory || [])];
    GameContext.dataLoaded = data.dataLoaded !== false;

    const name = data.currentStateName || 'WaitingToStart';
    const st = stateManager.states.get(name);
    if (!st) {
        console.error('[Sync] Unknown state:', name);
        return;
    }

    stateManager.currentState = st;
    GameContext.currentState = st;

    applyUISnapshot(data.ui);
    updateScoreDisplays();

    try {
        st.updateHints(GameContext);
    } catch (e) {
        console.warn('[Sync] updateHints:', e);
    }
}

/** Отправить полный снимок зрителю (только окно ведущего). */
export function broadcastFullSyncFromAdmin() {
    if (!isAdminElectron() || !window.electronGame?.sendFullSync) return;
    window.electronGame.sendFullSync(buildFullSyncPayload());
}

const MIRROR_IGNORE_KEYS = new Set(['F1', 'F2', 'F11']);

function handleMirrorPayload(payload, stateManager) {
    if (!payload || !stateManager) return;
    if (payload.type === 'key' && payload.key != null) {
        if (MIRROR_IGNORE_KEYS.has(payload.key)) return;
        stateManager.handleKey(payload.key);
    } else if (payload.type === 'undo') {
        stateManager.goToPreviousState();
    }
}

/**
 * Вызывается после initDOM + stateManager, до или после changeState (для зрителя — без начального state).
 */
export function setupElectronSync(stateManager) {
    if (typeof window.electronGame === 'undefined') return;

    const role = getRole();

    if (role === 'display') {
        window.electronGame.onMirror((payload) => handleMirrorPayload(payload, stateManager));

        window.electronGame.onFullSync((data) => {
            applyFullSync(data, stateManager);
        });

        requestAnimationFrame(() => {
            window.electronGame.notifyDisplayReady();
        });
    }

    if (role === 'admin') {
        window.electronGame.onRequestFullSync(() => {
            broadcastFullSyncFromAdmin();
        });
    }
}
