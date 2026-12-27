// Installieren, Aktualisieren und Sichern
const App = (() => {
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const day = 864e5, standalone = () => matchMedia('(display-mode: standalone)').matches;
  let ask = null, old = null;
  const A = { get: null, set: null, toast: null, busy: () => false };

  A.backup = first => `<section class="stackv"><h2>Sicherung</h2><p class="soft">Deine Einträge liegen nur auf diesem Gerät. Speichere ab und zu eine Sicherung, z. B. in Google Drive. Damit holst du alles zurück, wenn du das Handy wechselst.</p><div class="row">${first ? '' : '<button data-x="save">Sicherung speichern</button>'}<button data-x="load">Sicherung einspielen</button></div><p class="err" id="berr" role="alert"></p><p class="soft">${last()}Version ${self.APP_VERSION}</p></section>`;
  const last = () => { const t = +store('ironman-backup'); return t ? `Letzte Sicherung: ${new Date(t).toLocaleDateString('de-DE')}. ` : ''; };
  A.hint = () => {
    const n = Object.values(A.get().docs).reduce((a, w) => a + w.sessions.filter(s => s.log).length, 0), t = +store('ironman-backup') || 0;
    const inst = ask && !standalone() ? '<div class="wrap" style="padding-block:14px"><button class="pri" style="width:100%" data-x="install">App installieren</button></div>' : '';
    return inst + (n >= 5 && Date.now() - t > 30 * day ? '<div class="wrap" style="padding-block:14px"><div class="hint stackv"><p>Zeit für eine Sicherung deiner Einträge.</p><button data-x="save">Sicherung speichern</button></div></div>' : '');
  };

  function save() {
    const d = new Date(), name = `ironman-sicherung-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'ironman-plan', v: 1, ...A.get() })], { type: 'application/json' }));
    a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    store('ironman-backup', Date.now()); A.toast('Sicherung liegt in deinen Downloads');
  }
  const okFood = f => f && typeof f.days === 'object' && Object.entries(f.days).every(([k, L]) => okDay(k) && Array.isArray(L)) ? { days: f.days, words: f.words || {}, no: String(f.no || '') } : { days: {}, words: {}, no: '' };
  const okDay = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
  function load() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json,text/plain';
    i.onchange = async () => {
      try {
        const x = JSON.parse(await i.files[0].text());
        if (x.app !== 'ironman-plan' || !okDay(x.cfg?.start) || !Array.isArray(x.cfg.days) || typeof x.docs !== 'object' || !Object.entries(x.docs).every(([k, w]) => okDay(k) && Array.isArray(w.sessions))) throw 0;
        old = JSON.parse(JSON.stringify(A.get())); A.set({ cfg: x.cfg, docs: x.docs, food: okFood(x.food), xtra: x.xtra });
        A.toast('Sicherung eingespielt', old.cfg ? () => A.set(old) : null);
      } catch { const e = document.querySelector('#berr'); if (e) e.textContent = 'Das ist keine passende Sicherungsdatei. Es wurde nichts geändert.'; }
    };
    i.click();
  }
  addEventListener('click', async e => {
    const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return;
    if (x === 'save') save(); if (x === 'load') load();
    if (x === 'install' && ask) { const p = ask; ask = null; e.target.closest('[data-x]').parentElement.remove(); p.prompt(); }
  });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (A.get?.().cfg && !A.busy()) dispatchEvent(new Event('hashchange')); const m = document.querySelector('main'); if (m && !document.querySelector('[data-x=install]')) m.insertAdjacentHTML('afterbegin', '<div class="wrap" style="padding-block:14px"><button class="pri" style="width:100%" data-x="install">App installieren</button></div>'); });
  addEventListener('appinstalled', () => { ask = null; document.querySelector('[data-x=install]')?.parentElement.remove(); });

  // Neue Version: im Hintergrund laden, dann neu starten, aber nie mitten in einer Eingabe
  if ('serviceWorker' in navigator) addEventListener('load', async () => {
    navigator.storage?.persist?.();
    const had = !!navigator.serviceWorker.controller; let fresh = false;
    const go = () => { if (fresh && !A.busy()) location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; go(); } });
    addEventListener('click', () => setTimeout(go, 300));
    try { const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); } catch { }
  });
  return A;
})();
