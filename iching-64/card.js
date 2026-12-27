// 六十四卦共用卦象卡元件：圖鑑頁、coin-divination、dayan-divination 共用。
// 需先載入同資料夾 data.js（window.ICHING64）。
(function () {
  'use strict';
  if (!window.ICHING64) return;

  var byBits = {}, byName = {}, byNum = {};
  window.ICHING64.forEach(function (g) {
    byBits[g.bits.join('')] = g;
    byName[g.name] = g;
    byNum[g.n] = g;
  });

  var CSS = [
    '.ic64-card{font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;color:#2b2118;background:#fffaf0;border:1px solid rgba(90,70,48,.25);border-radius:14px;overflow:hidden;margin:10px 0;text-align:left}',
    '.ic64-card img.ic64-hero{width:100%;display:block;aspect-ratio:16/9;object-fit:cover}',
    '.ic64-body{padding:12px 16px 14px}',
    '.ic64-title{font-size:22px;font-weight:700;margin:0 0 2px}',
    '.ic64-sub{font-size:13px;color:#7a6a55;margin:0 0 8px}',
    '.ic64-label{font-size:12px;font-weight:700;color:#a87b32;letter-spacing:.12em;margin:10px 0 2px}',
    '.ic64-text{font-size:15px;line-height:1.65;margin:0}',
    '.ic64-remind{background:#f3e9d2;border-radius:8px;padding:8px 12px;margin-top:10px;font-size:15px;line-height:1.6}',
    '.ic64-credit{font-size:11px;color:#9a8a72;padding:0 16px 10px}',
    '.ic64-lines{display:inline-flex;flex-direction:column-reverse;gap:4px;vertical-align:middle;margin-right:10px}',
    '.ic64-line{display:flex;align-items:center;gap:3px;height:7px}',
    '.ic64-seg{height:7px;background:#3a2c1c;border-radius:2px}',
    '.ic64-seg.full{width:52px}.ic64-seg.half{width:23px}',
    '.ic64-mark{font-size:12px;color:#b63d2c;font-weight:700;width:14px}',
    '.ic64-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0}',
    '.ic64-mini{font-family:inherit;text-align:left;background:#fffaf0;border:1px solid rgba(90,70,48,.25);border-radius:12px;overflow:hidden;padding:0;cursor:pointer;min-height:44px}',
    '.ic64-mini img{width:100%;display:block;aspect-ratio:16/9;object-fit:cover}',
    '.ic64-mini .ic64-mini-body{padding:8px 10px 10px}',
    '.ic64-mini .ic64-mini-kind{font-size:11px;font-weight:700;color:#a87b32;letter-spacing:.12em}',
    '.ic64-mini .ic64-mini-name{font-size:16px;font-weight:700;margin:1px 0}',
    '.ic64-mini .ic64-mini-remind{font-size:13px;line-height:1.55;color:#4a3a28;margin:0}',
    '.ic64-note{font-size:14px;color:#7a6a55;margin:10px 0}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // bits: 由下而上 6 個 0/1；moving: 動爻 index 陣列（可省略）
  function linesHTML(bits, moving) {
    var html = '<span class="ic64-lines" aria-hidden="true">';
    for (var i = 0; i < 6; i++) {
      var mark = '';
      if (moving && moving.indexOf(i) >= 0) mark = bits[i] ? '○' : '×';
      html += '<span class="ic64-line">' +
        (bits[i]
          ? '<span class="ic64-seg full"></span>'
          : '<span class="ic64-seg half"></span><span class="ic64-seg half"></span>') +
        '<span class="ic64-mark">' + mark + '</span></span>';
    }
    return html + '</span>';
  }

  function cardHTML(g, base, moving) {
    // 影片模式（?video=1）圖片改 eager，避免逐格截圖時主圖未載入
    var loading = document.documentElement.classList.contains('video-mode') ? 'eager' : 'lazy';
    return '<div class="ic64-card">' +
      '<img class="ic64-hero" src="' + base + g.image + '" alt="' + esc(g.name) + '自然場景示意圖" loading="' + loading + '">' +
      '<div class="ic64-body">' +
      linesHTML(g.bits, moving) +
      '<span style="display:inline-block;vertical-align:middle">' +
      '<span class="ic64-title">第' + g.n + '卦 ' + esc(g.name) + '</span><br>' +
      '<span class="ic64-sub">上' + g.upper + '（' + g.upperNature + '）・下' + g.lower + '（' + g.lowerNature + '）｜' + esc(g.keyword) + '</span></span>' +
      '<p class="ic64-label">卦意</p><p class="ic64-text">' + esc(g.meaning) + '</p>' +
      '<p class="ic64-label">自然畫面</p><p class="ic64-text">' + esc(g.nature) + '</p>' +
      '<p class="ic64-label">人的處境</p><p class="ic64-text">' + esc(g.situation) + '</p>' +
      '<div class="ic64-remind"><strong>一句提醒：</strong>' + esc(g.reminder) + '</div>' +
      '</div><div class="ic64-credit">圖片為 AI 生成示意圖，文字出自《從太極到六十四卦：人在天地之間》</div></div>';
  }

  function miniHTML(kind, g, base) {
    var loading = document.documentElement.classList.contains('video-mode') ? 'eager' : 'lazy';
    return '<button type="button" class="ic64-mini" data-ic64-num="' + g.n + '">' +
      '<img src="' + base + g.image + '" alt="' + esc(g.name) + '示意圖" loading="' + loading + '">' +
      '<span class="ic64-mini-body" style="display:block">' +
      '<span class="ic64-mini-kind">' + kind + '</span>' +
      '<span class="ic64-mini-name" style="display:block">第' + g.n + '卦 ' + esc(g.name) + '</span>' +
      '<span class="ic64-mini-remind" style="display:block">' + esc(g.reminder) + '</span>' +
      '</span></button>';
  }

  // values: 由下而上六爻數字 6/7/8/9。base: iching-64 資料夾相對路徑（結尾含 /）。
  function renderResult(el, values, base) {
    base = base || '';
    if (!el || !values || values.length !== 6) { if (el) el.innerHTML = ''; return; }
    var bits = values.map(function (v) { return (v === 7 || v === 9) ? 1 : 0; });
    var moving = [];
    values.forEach(function (v, i) { if (v === 6 || v === 9) moving.push(i); });
    var ben = byBits[bits.join('')];
    var html = cardHTML(ben, base, moving);
    var minis = '';
    if (moving.length) {
      var zhiBits = bits.slice();
      moving.forEach(function (i) { zhiBits[i] = 1 - zhiBits[i]; });
      minis += miniHTML('之卦', byBits[zhiBits.join('')], base);
    } else {
      html += '<p class="ic64-note">無動爻：沒有之卦，以本卦為準。</p>';
    }
    var hu = [bits[1], bits[2], bits[3], bits[2], bits[3], bits[4]];
    var cuo = bits.map(function (b) { return 1 - b; });
    var zong = bits.slice().reverse();
    minis += miniHTML('互卦', byBits[hu.join('')], base);
    minis += miniHTML('錯卦', byBits[cuo.join('')], base);
    minis += miniHTML('綜卦', byBits[zong.join('')], base);
    html += '<div class="ic64-row">' + minis + '</div><div class="ic64-expand"></div>';
    el.innerHTML = html;
    el.querySelectorAll('.ic64-mini').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var g = byNum[btn.getAttribute('data-ic64-num')];
        var box = el.querySelector('.ic64-expand');
        box.innerHTML = cardHTML(g, base);
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
  }

  window.IChing64Card = {
    byBits: byBits, byName: byName, byNum: byNum,
    linesHTML: linesHTML, cardHTML: cardHTML, renderResult: renderResult
  };
})();
