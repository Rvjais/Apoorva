/*
 * SKINIC palette preview widget (client review only).
 *
 * Recolours the browns and creams of the whole page and leaves the gold as is.
 * Each brand colour found in the page's CSS is swapped once for a CSS variable
 * whose fallback is the original colour, so choosing a palette only sets
 * variables, and "Original" only removes them.
 *
 * To remove it: delete this file and the palette-switcher.js <script> line in
 * the <head> of each page.
 */
(function () {
  'use strict';

  // deep: hero / footer, base: headings and dark sections, soft: body text,
  // accent: small labels, links and hovers, ivory / sand / parchment: backgrounds
  var PALETTES = [
    { id: 'original', name: 'Original Brown', deep: '#3D291F', base: '#4A3327', soft: '#5E473B', accent: '#8C5B38', ivory: '#FCF9F5', sand: '#F6EFE6', parchment: '#EDE4D9' },
    { id: 'emerald', name: 'Emerald Green', deep: '#12332B', base: '#1B4439', soft: '#3F6158', accent: '#2F6B57', ivory: '#FAFAF5', sand: '#EFF3EC', parchment: '#E0E8DF' },
    { id: 'navy', name: 'Midnight Navy', deep: '#14213A', base: '#1E2F4F', soft: '#465672', accent: '#3A5A8C', ivory: '#FAFAF8', sand: '#EFF2F6', parchment: '#E0E6EE' },
    { id: 'burgundy', name: 'Burgundy Wine', deep: '#3E1220', base: '#541C2D', soft: '#74404F', accent: '#8F3049', ivory: '#FDF9F7', sand: '#F8EEEC', parchment: '#EFDFDD' },
    { id: 'plum', name: 'Royal Plum', deep: '#2E1A35', base: '#41264A', soft: '#64496C', accent: '#7A4A86', ivory: '#FCF9FB', sand: '#F4EEF5', parchment: '#E8DEEA' },
    { id: 'teal', name: 'Deep Teal', deep: '#0F3238', base: '#17454D', soft: '#3F656C', accent: '#20707A', ivory: '#F9FBFA', sand: '#EBF3F3', parchment: '#DAE7E8' },
    { id: 'charcoal', name: 'Soft Charcoal', deep: '#1F2022', base: '#2E3033', soft: '#55585C', accent: '#80602C', ivory: '#FAFAF8', sand: '#F2F1EE', parchment: '#E5E3DE' },
    { id: 'olive', name: 'Olive Sage', deep: '#2C3324', base: '#3E4733', soft: '#5F6853', accent: '#606D3C', ivory: '#FBFBF6', sand: '#F2F3EA', parchment: '#E4E7D8' },
    { id: 'rose', name: 'Dusty Rose', deep: '#4A2A35', base: '#633B48', soft: '#7D5763', accent: '#9A4A63', ivory: '#FEF9F8', sand: '#FAEFEF', parchment: '#F1DFE0' },
    { id: 'slate', name: 'Slate Blue', deep: '#26323D', base: '#374654', soft: '#586774', accent: '#42657F', ivory: '#FAFBFB', sand: '#EFF3F5', parchment: '#E0E7EB' },
    { id: 'indigo', name: 'Royal Indigo', deep: '#1F1B45', base: '#2D2860', soft: '#544F80', accent: '#5147A0', ivory: '#FBFAFD', sand: '#F1F0F8', parchment: '#E2E0F0' }
  ];
  var GOLD = '#CBA467';
  var STORE = 'skinic-palette';
  var STORE_OPACITY = 'skinic-palette-opacity';
  var STORE_OPEN = 'skinic-palette-open';

  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage blocked */ } }

  function hexToRgb(hex) {
    var h = hex.slice(1);
    if (h.length < 6) h = h.replace(/./g, '$&$&');
    return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
  }
  function mix(a, b, t) {
    return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); });
  }

  // Brand browns and creams only: gold, pure greys, WhatsApp green and error reds are left alone.
  function isRecolourable(c) {
    var max = Math.max.apply(null, c), min = Math.min.apply(null, c), d = max - min;
    if (!d || max !== c[0]) return false;
    var hue = 60 * (c[1] - c[2]) / d;
    if (hue < 8 || hue > 60) return false;
    var isGold = c[0] + c[1] + c[2] >= 375 && d / max > 0.2 && hue >= 26;
    return !isGold;
  }

  // Places a colour on the palette's dark-to-light ramp, by brightness (r+g+b) in the original design.
  function recolour(c, p) {
    var deep = hexToRgb(p.deep), accent = hexToRgb(p.accent), white = [255, 255, 255];
    var ramp = [
      [0, [0, 0, 0]], [133, deep], [164, hexToRgb(p.base)], [224, hexToRgb(p.soft)],
      [287, accent], [401, mix(accent, white, 0.35)], [682, hexToRgb(p.parchment)],
      [715, hexToRgb(p.sand)], [746, hexToRgb(p.ivory)], [765, white]
    ];
    var sum = c[0] + c[1] + c[2];
    for (var i = 1; i < ramp.length; i++) {
      if (sum <= ramp[i][0]) {
        return mix(ramp[i - 1][1], ramp[i][1], (sum - ramp[i - 1][0]) / (ramp[i][0] - ramp[i - 1][0]));
      }
    }
    return white;
  }

  var root = document.documentElement;
  var seen = {}; // variable name -> { rgb: original colour, fades: follows the opacity slider }
  var current = PALETTES.filter(function (p) { return p.id === read(STORE); })[0] || PALETTES[0];
  var opacity = Math.min(100, Math.max(40, Number(read(STORE_OPACITY)) || 100));

  // Opacity is shown as the solid colour you would see over white, so its hex can be reused as is.
  function fade(c) { return mix([255, 255, 255], c, opacity / 100); }

  function toHex(c) {
    return '#' + c.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase();
  }

  function valueOf(name) {
    var item = seen[name];
    var c = current.id === 'original' ? item.rgb : recolour(item.rgb, current);
    return (item.fades ? fade(c) : c).join(' ');
  }

  function setVar(name) {
    if (current.id === 'original' && opacity === 100) root.style.removeProperty(name);
    else root.style.setProperty(name, valueOf(name));
  }

  // The curved section edges are drawn with the text colour but have to match a background.
  function syncCurves() {
    Array.prototype.forEach.call(document.querySelectorAll('.section-curve'), function (el) {
      Object.keys(seen).forEach(function (name) {
        if (!seen[name].fades) {
          var solid = name.replace('--pal-text-', '--pal-');
          el.style.setProperty(name, valueOf(seen[solid] ? solid : name));
        }
      });
    });
  }

  var COLOUR = /#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-z])|rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,\/]\s*((?:[^()]|\([^()]*\))+))?\)/gi;

  // Text, and see-through layers such as photo overlays and shadows, keep full strength so words stay readable.
  function convert(value, isText) {
    return value.replace(COLOUR, function (match, hex, r, g, b, alpha) {
      var c = hex ? hexToRgb('#' + hex) : [+r, +g, +b];
      if (!isRecolourable(c)) return match;
      var keeps = isText || parseFloat(alpha) < 1;
      var name = (keeps ? '--pal-text-' : '--pal-') + c.join('-');
      if (!seen[name]) { seen[name] = { rgb: c, fades: !keeps }; setVar(name); }
      return 'rgb(var(' + name + ', ' + c.join(' ') + ')' + (alpha ? ' / ' + alpha.trim() : '') + ')';
    });
  }

  // A shorthand containing var() reports its longhands as empty, so it is read by its own name.
  var SHORTHANDS = ['background', 'border', 'border-color', 'border-top', 'border-right', 'border-bottom', 'border-left', 'outline'];

  function convertStyle(style) {
    Array.prototype.slice.call(style).concat(SHORTHANDS).forEach(function (prop) {
      var value = style.getPropertyValue(prop);
      if (SHORTHANDS.indexOf(prop) >= 0 && value.indexOf('var(') < 0) return;
      if (value.indexOf('#') < 0 && value.indexOf('rgb') < 0) return;
      if (value.indexOf('url(') >= 0) return;
      var next = convert(value, prop === 'color');
      if (next !== value) style.setProperty(prop, next, style.getPropertyPriority(prop));
    });
  }

  function convertRules(rules) {
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].style) convertStyle(rules[i].style);
      if (rules[i].cssRules) convertRules(rules[i].cssRules);
    }
  }

  function convertPage() {
    Array.prototype.forEach.call(document.styleSheets, function (sheet) {
      var rules;
      try { rules = sheet.cssRules; } catch (e) { return; } // sheet from another site
      if (rules) convertRules(rules);
    });
    syncCurves();
  }

  function apply(palette) {
    current = palette;
    Object.keys(seen).forEach(setVar);
    syncCurves();
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = toHex(fade(hexToRgb(palette.deep)));
  }

  // Tailwind's browser build rewrites its <style> whenever new classes appear.
  new MutationObserver(convertPage).observe(document.head, { childList: true, subtree: true, characterData: true });
  convertPage();
  apply(current);

  function buildWidget() {
    var host = document.createElement('div');
    host.id = 'palette-switcher';
    var shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML =
      '<style>' +
      ':host{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:70;font-family:Manrope,system-ui,sans-serif}' +
      '*{box-sizing:border-box}' +
      '[hidden]{display:none!important}' +
      '.panel{background:#fff;border:1px solid #d9d9d9;border-radius:16px;box-shadow:0 14px 40px -10px rgba(0,0,0,.45);padding:10px 12px;color:#222}' +
      '.top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;font-size:12px;font-weight:600;white-space:nowrap}' +
      'button{font:inherit;cursor:pointer;color:inherit}' +
      '.hide{border:0;background:none;padding:2px 4px;color:#555;text-decoration:underline}' +
      '.boxes{display:grid;grid-template-columns:repeat(11,34px);gap:6px}' +
      '.box{width:34px;height:34px;padding:0;border:1px solid rgba(0,0,0,.25);border-radius:9px;overflow:hidden;display:grid;grid-template-rows:2fr 1fr;background:none}' +
      '.box span{display:block}.box .low{display:grid;grid-template-columns:1fr 1fr}' +
      '.box[aria-pressed=true]{outline:2px solid #222;outline-offset:2px}' +
      'button:focus-visible{outline:2px solid #1a73e8;outline-offset:2px}' +
      '.open{display:flex;align-items:center;gap:8px;border:1px solid #d9d9d9;border-radius:999px;background:#fff;color:#222;padding:8px 14px;font-size:12px;font-weight:600;box-shadow:0 10px 28px -8px rgba(0,0,0,.45)}' +
      '.dot{width:14px;height:14px;border-radius:50%}' +
      '.fade{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:12px;font-weight:600}' +
      '.fade input{flex:1;min-width:0;margin:0;accent-color:#222}.fade output{width:36px;text-align:right}' +
      '.codes{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px}' +
      '.code{border:1px solid #d9d9d9;border-radius:9px;background:#fff;padding:5px 4px;font-size:10px;line-height:1.35;text-align:center;color:#555}' +
      '.code:hover{border-color:#222}.code b{display:block;font-size:11px;color:#222;user-select:text}' +
      '.code i{display:block;height:10px;border-radius:4px;border:1px solid rgba(0,0,0,.15);margin-bottom:3px}' +
      '@media(max-width:639px){:host{bottom:calc(66px + env(safe-area-inset-bottom))}.boxes{grid-template-columns:repeat(6,1fr);justify-items:center}.panel{width:min(340px,calc(100vw - 20px))}.codes{grid-template-columns:repeat(3,1fr)}}' +
      '</style>' +
      '<div class="panel" role="group" aria-label="Colour palette preview"><div class="top"><span class="name" aria-live="polite"></span>' +
      '<button type="button" class="hide">Hide</button></div><div class="boxes"></div>' +
      '<label class="fade">Opacity<input type="range" min="40" max="100" step="5"><output></output></label>' +
      '<div class="codes"></div></div>' +
      '<button type="button" class="open"><span class="dot"></span>Colours</button>';

    var panel = shadow.querySelector('.panel');
    var opener = shadow.querySelector('.open');
    var boxes = shadow.querySelector('.boxes');

    var slider = shadow.querySelector('input');
    var codes = shadow.querySelector('.codes');
    var title = shadow.querySelector('.name');
    var CODES = [['Main', 'base'], ['Dark', 'deep'], ['Accent', 'accent'], ['Light', 'sand'], ['Gold', null]];

    function copy(text) {
      var box = document.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(box);
      box.select();
      var ok = document.execCommand('copy');
      box.remove();
      title.textContent = ok ? 'Copied ' + text : 'Copy failed, code is ' + text;
      clearTimeout(copy.timer);
      copy.timer = setTimeout(refresh, 1600);
    }

    CODES.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'code';
      button.title = 'Click to copy';
      button.innerHTML = '<i></i>' + item[0] + '<b></b>';
      button.addEventListener('click', function () { copy(button.querySelector('b').textContent); });
      codes.appendChild(button);
    });
    slider.addEventListener('input', function () {
      opacity = Number(slider.value);
      write(STORE_OPACITY, String(opacity));
      apply(current);
      refresh();
    });

    function refresh() {
      title.textContent = current.name;
      shadow.querySelector('.dot').style.background = current.base;
      slider.value = opacity;
      shadow.querySelector('output').textContent = opacity + '%';
      CODES.forEach(function (item, i) {
        var hex = item[1] ? toHex(fade(hexToRgb(current[item[1]]))) : GOLD;
        codes.children[i].querySelector('i').style.background = hex;
        codes.children[i].querySelector('b').textContent = hex;
      });
      Array.prototype.forEach.call(boxes.children, function (box, i) {
        box.setAttribute('aria-pressed', String(PALETTES[i] === current));
      });
    }
    function setOpen(open) {
      panel.hidden = !open;
      opener.hidden = open;
      write(STORE_OPEN, open ? '1' : '0');
    }

    PALETTES.forEach(function (p) {
      var box = document.createElement('button');
      box.type = 'button';
      box.className = 'box';
      box.title = p.name;
      box.setAttribute('aria-label', p.name);
      box.innerHTML = '<span style="background:' + p.base + '"></span><span class="low"><span style="background:' + GOLD +
        '"></span><span style="background:' + p.parchment + '"></span></span>';
      box.addEventListener('click', function () {
        apply(p);
        write(STORE, p.id);
        refresh();
      });
      boxes.appendChild(box);
    });
    shadow.querySelector('.hide').addEventListener('click', function () { setOpen(false); opener.focus(); });
    opener.addEventListener('click', function () { setOpen(true); shadow.querySelector('.hide').focus(); });

    setOpen(read(STORE_OPEN) !== '0');
    refresh();
    document.body.appendChild(host);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildWidget);
  else buildWidget();
})();
