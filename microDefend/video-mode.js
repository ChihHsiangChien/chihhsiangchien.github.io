/* MicroDefend 影片模式 — 只在網址帶 ?video=1 時啟用，一般模式完全不執行任何邏輯。
 * 載入順序：本檔在 script.js 之前載入，seeded RNG 與 rAF 閘門在主程式啟動前就裝好。
 * 設計原則：控制 API 一律呼叫既有按鈕 click / checkbox change，不複製主程式邏輯。
 * 用法：index.html?video=1&seed=42（seed 預設 42）
 */
(function () {
    'use strict';
    var params = new URLSearchParams(window.location.search);
    if (params.get('video') !== '1') return; // 一般模式：到此為止，什麼都不裝

    // ---------- Seeded RNG（mulberry32），只取代影片模式下的 Math.random ----------
    var seedParam = parseInt(params.get('seed') || '42', 10);
    var currentSeed = Number.isFinite(seedParam) ? seedParam : 42;
    function mulberry32(a) {
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    var rng = mulberry32(currentSeed);
    Math.random = function () { return rng(); };
    function reseed(n) {
        currentSeed = (n === undefined || n === null) ? 42 : (parseInt(n, 10) | 0);
        rng = mulberry32(currentSeed);
        return currentSeed;
    }

    // ---------- rAF 閘門：pause / resume / stepFrames，不改主迴圈 ----------
    var origRAF = window.requestAnimationFrame.bind(window);
    var origCancel = window.cancelAnimationFrame.bind(window);
    var paused = false;
    var held = [];
    var nextFakeId = 1;
    window.requestAnimationFrame = function (cb) {
        if (paused) {
            var id = nextFakeId++;
            held.push({ id: id, cb: cb });
            return id;
        }
        return origRAF(cb);
    };
    window.cancelAnimationFrame = function (id) {
        held = held.filter(function (h) { return h.id !== id; });
        origCancel(id);
    };
    // 虛擬時鐘：主程式部分繪圖用 Date.now() 做正弦擺動；paused 時凍結、stepFrames 時以 60fps 推進，
    // 讓分段擷取的畫面不隨真實時間漂移。未 pause 時完全用原生 Date.now()，行為不變。
    var realDateNow = Date.now.bind(Date);
    var virtualNow = null;
    Date.now = function () {
        return (paused && virtualNow !== null) ? virtualNow : realDateNow();
    };
    function pause() {
        if (!paused) virtualNow = realDateNow();
        paused = true;
        return true;
    }
    function resume() {
        if (!paused) return true;
        paused = false;
        virtualNow = null;
        var h = held; held = [];
        h.forEach(function (item) { origRAF(item.cb); });
        return true;
    }
    // 只在 paused 時有作用：同步推進被閘門 hold 住的 frame callback n 次（確定性分段擷取用）
    function stepFrames(n) {
        n = Math.max(1, parseInt(n, 10) || 1);
        for (var i = 0; i < n; i++) {
            if (virtualNow !== null) virtualNow += 1000 / 60;
            var h = held; held = [];
            var t = performance.now();
            h.forEach(function (item) { item.cb(t); });
        }
        return held.length;
    }

    // ---------- 版面：切到影片模式外觀 ----------
    if (document.body) document.body.classList.add('video-mode');
    document.documentElement.classList.add('video-mode');

    // ---------- 控制 API：全部走既有按鈕 / 開關 ----------
    function $(id) { return document.getElementById(id); }
    function clickId(id) {
        var el = $(id);
        if (!el) throw new Error('__microDefend: element not found #' + id);
        el.click();
        return true;
    }
    function setCheckbox(id, on) {
        var el = $(id);
        if (!el) throw new Error('__microDefend: element not found #' + id);
        if (el.checked !== !!on) {
            el.checked = !!on;
            el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        return el.checked;
    }
    function pick(ids, n, name) {
        if (!Number.isInteger(n) || n < 1 || n > ids.length) {
            throw new Error('__microDefend.' + name + ': out of range 1-' + ids.length + ', got ' + n);
        }
        return clickId(ids[n - 1]);
    }

    var COAG_IDS = ['btn-cut-skin', 'btn-platelet-plug', 'btn-fibrin-mesh', 'btn-scab-heal', 'btn-scab-fall'];
    var LYMPH_IDS = ['btn-t2-step-inflow', 'btn-t2-step-apc', 'btn-t2-step-bcell', 'btn-t2-step-clonal', 'btn-t2-step-antibody'];
    var CONFLUENCE_IDS = ['btn-t3-step-confluence', 'btn-t3-toggle-valve', 'btn-t3-hemodynamics'];
    var MARROW_IDS = ['btn-t4-step-hsc', 'btn-t4-step-bcell', 'btn-t4-step-neutrophil', 'btn-t4-step-llpc'];
    var PATHOGEN_IDS = { bacteria: 'btn-spawn-bacteria', virus: 'btn-spawn-virus', parasite: 'btn-spawn-parasite' };
    var WBC_IDS = {
        neutro: 'btn-spawn-neutro', mono: 'btn-spawn-mono', eosino: 'btn-spawn-eosino',
        baso: 'btn-spawn-baso', bcell: 'btn-spawn-bcell', tcell: 'btn-spawn-tcell'
    };
    var RESET_BY_TAB = { 'tab-1': 'reset-btn', 'tab-2': 'btn-t2-reset', 'tab-3': 'btn-t3-reset', 'tab-4': 'btn-t4-reset' };

    function currentTabId() {
        var btn = document.querySelector('.tabs-nav .tab-btn.active');
        return btn ? (btn.getAttribute('data-tab') || 'tab-1') : 'tab-1';
    }
    function statText(id) {
        var el = $(id);
        return el ? el.textContent.trim() : null;
    }
    function statNum(id) {
        var t = statText(id);
        if (t === null) return null;
        var m = t.match(/-?\d+/);
        return m ? parseInt(m[0], 10) : null;
    }

    window.__microDefend = {
        version: 1,
        videoMode: true,
        seed: function () { return currentSeed; },
        reseed: reseed,
        pause: pause,
        resume: resume,
        isPaused: function () { return paused; },
        stepFrames: stepFrames,

        switchTab: function (n) {
            if (!Number.isInteger(n) || n < 1 || n > 4) throw new Error('__microDefend.switchTab: out of range 1-4, got ' + n);
            return clickId('tab-btn-' + n);
        },
        coagStage: function (n) { return pick(COAG_IDS, n, 'coagStage'); },
        inflammation: function (effect, on) {
            var btn = document.querySelector('#controls-tab-1 .stage-btn.toggle-btn[data-effect="' + effect + '"]');
            if (!btn) throw new Error('__microDefend.inflammation: unknown effect ' + effect);
            var isOn = btn.classList.contains('active');
            if (isOn !== !!on) btn.click();
            return btn.classList.contains('active');
        },
        spawnPathogen: function (type) {
            if (!PATHOGEN_IDS[type]) throw new Error('__microDefend.spawnPathogen: unknown type ' + type);
            return clickId(PATHOGEN_IDS[type]);
        },
        spawnWBC: function (type) {
            if (!WBC_IDS[type]) throw new Error('__microDefend.spawnWBC: unknown type ' + type);
            return clickId(WBC_IDS[type]);
        },
        setMemory: function (type, on) {
            if (type !== 'bacteria' && type !== 'virus') throw new Error('__microDefend.setMemory: unknown type ' + type);
            return setCheckbox('toggle-memory-' + type, on);
        },
        lymphStep: function (n) { return pick(LYMPH_IDS, n, 'lymphStep'); },
        confluenceStep: function (n) { return pick(CONFLUENCE_IDS, n, 'confluenceStep'); },
        marrowStep: function (n) { return pick(MARROW_IDS, n, 'marrowStep'); },
        // reset()：重置目前分頁（各分頁用它自己的既有重置按鈕）；resetAll()：四個分頁全重置
        reset: function () { return clickId(RESET_BY_TAB[currentTabId()]); },
        resetAll: function () {
            ['btn-t2-reset', 'btn-t3-reset', 'btn-t4-reset', 'reset-btn'].forEach(function (id) { clickId(id); });
            return true;
        },
        setLabels: function (on) { return setCheckbox('toggle-labels', on); },
        state: function () {
            var coagBtns = document.querySelectorAll('#controls-tab-1 .coag-btn');
            var coagStage = 0;
            coagBtns.forEach(function (b, idx) { if (b.classList.contains('active')) coagStage = idx + 1; });
            var effects = [];
            document.querySelectorAll('#controls-tab-1 .stage-btn.toggle-btn.active').forEach(function (b) {
                effects.push(b.getAttribute('data-effect'));
            });
            return {
                videoMode: true,
                seed: currentSeed,
                paused: paused,
                tab: currentTabId(),
                coagStage: coagStage,
                inflammation: effects,
                memory: {
                    bacteria: $('toggle-memory-bacteria') ? $('toggle-memory-bacteria').checked : null,
                    virus: $('toggle-memory-virus') ? $('toggle-memory-virus').checked : null
                },
                labels: $('toggle-labels') ? $('toggle-labels').checked : null,
                counts: {
                    healthyCells: statNum('stat-healthy'),
                    mucusCleared: statNum('stat-mucus-cleared'),
                    bleedingPct: statNum('stat-bleeding'),
                    bacteria: statNum('stat-bacteria'),
                    virus: statNum('stat-virus'),
                    debris: statNum('stat-debris'),
                    tissueWBC: statNum('stat-wbc')
                },
                clot: statText('stat-clot'),
                memoryText: statText('stat-memory'),
                lymphText: statText('stat-lymph-text')
            };
        }
    };
})();
