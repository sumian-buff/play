'use strict';

const Platform = (() => {
  const key = 'marubakery.conveyor.v1';
  const art = ['dough', 'bread', 'frosted', 'cake', 'melt', 'oven', 'cream', 'berry', 'cut', 'gift', 'hopper', 'street', 'coast', 'shadows', 'crisp', 'coal', 'crumb', 'batter', 'sundae', 'freezer', 'tower', 'snow', 'lava', 'ice', 'bear', 'rabbit', 'penguin', 'lantern', ...Array.from({length:9}, (_,i)=>'shop'+Math.floor(i/3)+'-'+(1+i%3))];
  const soundNames = ['tick', 'pop', 'coin', 'cake'];
  function storage(read, write) {
    return {
      load() { try { const raw = read(key); return raw ? JSON.parse(raw) : null; } catch (_) { return null; } },
      save(s) { try { write(key, JSON.stringify(s)); return true; } catch (_) { return false; } }
    };
  }
  function browser() {
    const canvas = document.getElementById('bakery');
    const sound = {};
    let touchId = null;
    return {
      canvas, ...storage(k => localStorage.getItem(k), (k, v) => localStorage.setItem(k, v)),
      image: () => new Image(), frame: cb => window.requestAnimationFrame(cb),
      size() {
        const style = getComputedStyle(canvas);
        return { width: canvas.clientWidth, height: canvas.clientHeight, dpr: window.devicePixelRatio || 1,
          top: parseFloat(style.scrollMarginTop) || 0, bottom: parseFloat(style.scrollMarginBottom) || 0 };
      },
      bind(h) {
        const pos = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
        canvas.addEventListener('pointerdown', e => {
          if (touchId !== null || e.button !== 0) return;
          touchId = e.pointerId; canvas.setPointerCapture(touchId);
          h.down(pos(e)); e.preventDefault();
        });
        canvas.addEventListener('pointermove', e => {
          if (touchId !== e.pointerId) return;
          const points = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
          for (const p of points) h.move(pos(p));
          h.move(pos(e));
        });
        canvas.addEventListener('pointerup', e => {
          if (touchId === e.pointerId) { touchId = null; h.up(pos(e)); }
        });
        const cancel = () => { touchId = null; h.cancel(); };
        canvas.addEventListener('pointercancel', cancel);
        canvas.addEventListener('lostpointercapture', e => { if (e.pointerId === touchId) cancel(); });
        const hide = () => { cancel(); h.hide(); };
        document.addEventListener('visibilitychange', () => document.hidden ? hide() : h.show());
        window.addEventListener('pagehide', hide); window.addEventListener('pageshow', h.show);
        window.addEventListener('resize', h.resize);
      },
      unlock() {
        if (sound.ctx) { if (sound.ctx.state === 'suspended') sound.ctx.resume().catch(() => {}); return; }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { try { sound.ctx = new AC(); } catch (_) {} }
      },
      tone(name, pitch = 1) {
        const ac = sound.ctx;
        if (!ac || ac.state !== 'running') return;
        const notes = { tick: [390], pop: [520, 700], coin: [880, 1180], cake: [660, 825, 990, 1320] }[name];
        notes.forEach((f, i) => {
          const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.065;
          o.type = 'sine'; o.frequency.setValueAtTime(f * pitch, t); g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.07, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
          o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.14);
        });
      }
    };
  }
  function wechat(api) {
    const canvas = api.createCanvas(), sounds = {};
    let touchId = null;
    return {
      canvas, ...storage(k => api.getStorageSync(k), (k, v) => api.setStorageSync(k, v)),
      image: () => api.createImage(), frame: cb => requestAnimationFrame(cb),
      size() {
        const info = api.getWindowInfo ? api.getWindowInfo() : api.getSystemInfoSync();
        const safe = info.safeArea || {};
        const menu = api.getMenuButtonBoundingClientRect ? api.getMenuButtonBoundingClientRect() : null;
        return { width: info.windowWidth, height: info.windowHeight, dpr: info.pixelRatio || 1,
          top: Math.max(safe.top || 0, menu && menu.bottom > 0 ? menu.bottom + 3 : 0),
          bottom: Math.max(0, info.windowHeight - (safe.bottom || info.windowHeight)) };
      },
      bind(h) {
        const pos = p => ({ x: p.clientX ?? p.x, y: p.clientY ?? p.y });
        const find = e => Array.from(e.changedTouches || []).find(p => p.identifier === touchId);
        api.onTouchStart(e => {
          const t = e.changedTouches[0];
          if (touchId !== null || !t) return;
          touchId = t.identifier; h.down(pos(t));
        });
        api.onTouchMove(e => { const t = find(e); if (t) h.move(pos(t)); });
        api.onTouchEnd(e => { const t = find(e); if (t) { touchId = null; h.up(pos(t)); } });
        api.onTouchCancel(() => { touchId = null; h.cancel(); });
        api.onHide(() => { touchId = null; h.cancel(); h.hide(); }); api.onShow(h.show);
        if (api.onWindowResize) api.onWindowResize(h.resize);
      },
      unlock() {
        if (!api.createInnerAudioContext || sounds.tick) return;
        for (const name of soundNames) {
          const a = api.createInnerAudioContext(); a.src = 'assets/' + name + '.wav'; a.volume = 0.36; sounds[name] = a;
        }
      },
      tone(name, pitch = 1) { if (sounds[name]) { sounds[name].stop(); sounds[name].playbackRate = pitch; sounds[name].play(); } }
    };
  }
  async function images(platform) {
    const result = {};
    await Promise.all(art.map(name => new Promise((resolve, reject) => {
      const img = platform.image(); img.onload = () => { result[name] = img; resolve(); };
      img.onerror = () => reject(new Error('图片读取失败：' + name)); img.src = 'assets/' + name + '.png';
    })));
    return result;
  }
  function layout(size) {
    const scale = Math.min(size.width / 750, (size.height - size.top - size.bottom) / 1334);
    return { scale, left: (size.width - 750 * scale) / 2,
      top: size.top + (size.height - size.top - size.bottom - 1334 * scale) / 2 };
  }
  return { browser, wechat, images, layout, art };
})();
if (typeof module !== 'undefined') module.exports = Platform;
