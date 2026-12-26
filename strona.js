const $ = (s, w = document) => w.querySelector(s);
const html = document.documentElement, pl = () => html.lang === 'pl';
const los = (a, b) => a + Math.random() * (b - a);

// Najpierw te, na które ludzie najchętniej klikają; reszta po „Pokaż wszystkie”.
const NAJPIERW = ['pies', 'kot', 'kapibara', 'aksolotl', 'pandka', 'krowka', 'jednorozec', 'smok', 'chomik', 'lis', 'pingwin', 'krolik', 'wydra', 'panda', 'slon', 'zolw'];
const KOLEJNOSC = [...new Set([...NAJPIERW.map(n => ZWIERZAKI.findIndex(w => w[0] === n)), ...ZWIERZAKI.keys()])];

// ---------- Język ----------
const TYTUL = { pl: 'PulPet: zwierzak na pulpicie', en: document.title };
function jezyk(j) {
  html.lang = j;
  document.title = TYTUL[j];
  document.querySelectorAll('#stado span').forEach((s, i) => s.textContent = ZWIERZAKI[KOLEJNOSC[i]][pl() ? 1 : 2]);
  document.querySelectorAll('[data-pl]').forEach(o => o.setAttribute({ IMG: 'alt', BUTTON: 'title' }[o.tagName] ?? 'aria-label', o.dataset[j]));
  podpisz();
}
$('#jezyk').onclick = () => { history.replaceState(null, '', location.pathname + location.hash); jezyk(localStorage.jezyk = pl() ? 'en' : 'pl'); podpiszSiad(); rozmowy(); z.dymek.hidden = true; mierz(); film(); };
function podpisz() { klatka.setAttribute('aria-label', (pl() ? 'Pogłaszcz: ' : 'Pet: ') + ZWIERZAKI[z.nr][pl() ? 1 : 2]); }

// ---------- Zwierzak: ta sama fizyka, co w programie, tylko mniejsza ----------
const spokoj = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = 2600, KROK = [0, 7], STOI = 8, SIEDZI = 10, CIESZY = 12, SPADA = 14;
const el = $('#zwierzak'), klatka = $('.klatka', el), litery = [...$('#napis').querySelectorAll('span')];
const z = { x: 0, y: -200, vx: 0, vy: 0, lad: 0, faza: 0, kier: 1, co: 'spada', do: 0, nr: 0, w: 150, dymek: $('.dymek', el), slucha: spokoj };
let szczyty = [], napisL = 0, napisP = 0, waski = innerWidth <= 820;

/** Mierzy napis raz; po przewinięciu wystarczy dodać jego położenie. */
function mierz() {
  const n = $('#napis'), r = n.getBoundingClientRect(), s = getComputedStyle(n), c = document.createElement('canvas').getContext('2d');
  c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
  const linia = $('i', n).getBoundingClientRect().bottom - r.top;
  const w = c.canvas.width = Math.ceil(r.right + 40), h = c.canvas.height = Math.ceil(linia);
  c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; // zmiana wielkości płótna kasuje czcionkę
  litery.forEach(l => c.fillText(l.textContent, l.getBoundingClientRect().left, linia));
  const piksele = c.getImageData(0, 0, w, h).data;
  // Najwyższy punkt litery w każdej kolumnie: zwierzak chodzi po kształcie, a nie po ramce.
  szczyty = Array.from({ length: w }, (_, x) => { let y = 0; while (y < h && piksele[(y * w + x) * 4 + 3] < 128) y++; return y; });
  napisL = szczyty.findIndex(y => y < h);
  napisP = szczyty.findLastIndex(y => y < h);
  waski = innerWidth <= 820;
  z.baza = Math.max(104, Math.min(210, innerWidth * .145, innerHeight * .22));
  ubierz();
}
function ubierz() {
  z.w = z.baza * ZWIERZAKI[z.nr][3] * (z.dol && waski ? .7 : 1); // na telefonie w rogu mniejszy, żeby nie zasłaniał
  klatka.style.setProperty('--w', z.w + 'px');
  el.style.setProperty('--w', z.w + 'px');
}
/** Po czym teraz chodzi: litery, a gdy odjadą w górę, dolny brzeg ekranu. */
function podloga(x) {
  const g = $('#napis').getBoundingClientRect().top;
  // Na telefonie siedzi w samym rogu, na komputerze zostaje miejsce na przycisk.
  if (g < z.w * .55) return { y: innerHeight - 6, l: z.w * .4, p: document.documentElement.clientWidth - z.w * .4 - (waski ? 0 : 84), dol: true };
  const stopy = Math.max(z.w * .2, 34); // rozstaw łapek; przerwa węższa od niego to nie dziura
  const y = Math.min(...szczyty.slice(Math.max(0, Math.round(x - stopy)), Math.round(x + stopy)));
  return { y: g + y, l: napisL + z.w * .16, p: napisP - z.w * .16, dol: false };
}
function ustaw(k) { klatka.style.setProperty('--k', k); }
function wybierz(nr, x) {
  z.nr = nr;
  document.querySelectorAll('#stado button').forEach((b, i) => b.setAttribute('aria-pressed', KOLEJNOSC[i] === nr));
  const adres = `zwierzaki/${ZWIERZAKI[nr][0]}.webp`, obraz = new Image();
  obraz.onload = () => {
    if (z.nr !== nr) return;
    klatka.style.setProperty('--z', `url(${adres})`);
    podpisz();
    ubierz();
    z.dymek.hidden = true;
    z.ostatnia = null;
    Object.assign(z, { x: x ?? z.x, y: -z.w, vx: 0, vy: 0, co: 'spada', powie: true });
  };
  obraz.src = adres;
}
/** W rogu, żeby nie zasłaniać tekstu: po „Siad!”, na telefonie zawsze, a na komputerze tam, gdzie dużo się czyta. */
function wRog(f) { return f.dol && (z.slucha || waski || z.czytanie); }
const czytane = new Set();
const doCzytania = new IntersectionObserver(w => { w.forEach(x => czytane[x.isIntersecting ? 'add' : 'delete'](x.target)); z.czytanie = czytane.size > 0; }, { rootMargin: '-45% 0px 0px' });
['#pokaz', '#okno', '#bezpieczne', '#liga'].forEach(s => doCzytania.observe($(s)));
function mow() {
  const t = ZWIERZAKI[z.nr][pl() ? 7 : 8], i = z.ostatnia = ((z.ostatnia ?? Math.floor(los(0, t.length))) + 1) % t.length;
  z.dymek.textContent = t[i];
  z.dymek.hidden = true;
  void z.dymek.offsetWidth;
  z.dymek.hidden = false;
  z.skad = scrollY;
  z.cisza = performance.now() + 2600 + t[i].length * 55;
}
/** Dymek nie wychodzi poza ekran, ogonek dalej pokazuje na zwierzaka, a przy przewijaniu znika, żeby nie jechać z tekstem. */
function dymekNaEkranie() {
  if (z.dymek.hidden) return;
  if (performance.now() > z.cisza || z.dol && Math.abs(scrollY - z.skad) > 60) { z.dymek.hidden = true; return; }
  const w = z.dymek.offsetWidth, x = Math.max(10 - z.x, Math.min(-w / 2, innerWidth - 10 - w - z.x));
  z.dymek.style.left = x + 'px';
  z.dymek.style.setProperty('--ogon', Math.max(18, Math.min(w - 18, -x)) + 'px');
}
function serca() {
  if (spokoj) return;
  for (let i = 0; i < 3; i++) {
    const s = document.createElement('i');
    s.className = 'serce';
    s.style.cssText = `--x:${(i - 1) * 30 - 9}px;--o:${i * .11}s`;
    s.onanimationend = () => s.remove();
    el.append(s);
  }
}
function glaszcz() { z.co = 'cieszy'; z.do = performance.now() + 1500; serca(); mow(); }

let ostatnio = 0;
function krok(teraz) {
  const dt = Math.min(.034, (teraz - ostatnio) / 1000);
  ostatnio = teraz;
  const [, , , wielki, tempo, dlugi, kica] = ZWIERZAKI[z.nr], s = z.w / 300;
  const f = podloga(z.x);
  if (z.dol !== f.dol) {
    z.dol = f.dol;
    z.dymek.hidden = true;
    ubierz();
    document.body.classList.toggle('na-dole', f.dol);
  }
  let sx = 1, sy = 1, dy = 0;
  if (z.co === 'trzyma') {
    ustaw(SPADA);
  } else if (z.co === 'spada') {
    z.vy += G * dt;
    z.x += z.vx * dt;
    z.y += z.vy * dt;
    if (z.x < f.l || z.x > f.p) { z.vx *= -.5; z.x = Math.max(f.l, Math.min(f.p, z.x)); }
    const n = podloga(z.x);
    if (z.y >= n.y && z.vy > 0) {
      z.lad = Math.min(1, z.vy / 1500);
      Object.assign(z, { y: n.y, vy: 0, vx: 0, od: teraz, co: z.slucha ? 'siedzi' : z.skok ? 'idzie' : 'staje', do: teraz + (z.skok ? z.zostalo : 700), skok: false });
      if (z.powie) { z.powie = false; mow(); }
    }
    if (z.y > innerHeight + 400) z.y = -z.w;
    ustaw(z.skok ? 2 : SPADA);
    sy = 1 + Math.min(.12, Math.abs(z.vy) / 9000);
    sx = 2 - sy;
  } else {
    // Litery odjechały albo wróciły: spada na nowe miejsce, a w górę wraca z nieba.
    if (f.y - z.y > 40 && f.dol) { z.co = 'spada'; z.vy = 0; }
    else if (z.y - f.y > innerHeight * .25 && !f.dol) { Object.assign(z, { co: 'spada', y: -z.w, vy: 0 }); }
    else if (z.co === 'idzie') {
      const v = 62 * tempo * (z.w / 150) * (kica ? 1.25 : 1) * (wRog(f) ? 5 : 1);
      z.x += z.kier * v * dt;
      z.faza = (z.faza + v * dt / (dlugi * s * 1.250)) % 1;
      if (z.x < f.l) z.kier = 1;
      if (z.x > f.p) z.kier = -1;
      if (wRog(f)) {
        z.kier = 1;
        if (z.x >= f.p - 2) Object.assign(z, { co: 'siedzi', do: Infinity });
      }
      const n = podloga(z.x), roznica = n.y - z.y;
      if (!n.dol && Math.abs(roznica) > 8) {
        // Następna litera jest wyższa albo niższa: skacze na nią.
        const h = Math.max(0, -roznica) + z.w * .13;
        z.vy = -Math.sqrt(2 * G * h);
        const t = -z.vy / G + Math.sqrt(2 * (h + roznica) / G);
        Object.assign(z, { vx: z.kier * z.w * .34 / t, co: 'spada', skok: true, zostalo: Math.max(900, z.do - teraz) });
      } else z.y = n.y;
      ustaw(KROK[0] + Math.floor(z.faza * 8));
      if (kica) dy = -Math.abs(Math.sin(z.faza * Math.PI)) * z.w * .08;
      if (teraz > z.do && !wRog(f)) Object.assign(z, { co: 'siedzi', do: teraz + los(2200, 5200) });
    } else {
      z.y = f.y;
      z.x = Math.max(f.l, Math.min(f.p, z.x));
      if (wRog(f) ? z.co === 'siedzi' && z.x < f.p - 2 : z.do === Infinity && !z.slucha) z.do = 0; // siedział, a ma być gdzie indziej
      const mruga = teraz % 3400 < 130;
      if (z.co === 'cieszy') { ustaw(CIESZY + (teraz % 360 > 180)); dy = -Math.abs(Math.sin(teraz / 115)) * 7; }
      else ustaw((z.co === 'siedzi' ? SIEDZI : STOI) + mruga);
      if (teraz > z.do) {
        if (z.slucha && !f.dol || wRog(f) && (spokoj || z.x >= f.p - 2)) Object.assign(z, { x: wRog(f) ? f.p : z.x, co: 'siedzi', do: Infinity });
        else {
          if (z.co === 'siedzi' && !f.dol && Math.random() < .4) mow(); // na dole nie zasłania tekstu
          Object.assign(z, { co: 'idzie', do: teraz + los(5000, 11000), kier: Math.random() < .3 ? -z.kier : z.kier });
        }
      }
    }
    // Lądowanie: spłaszcza się i sprężynuje.
    const od = (teraz - (z.od ?? 0)) / 1000;
    if (od < .5) { sy = 1 - .26 * z.lad * Math.exp(-od * 9) * Math.cos(od * 24); sx = 2 - sy; }
  }
  el.style.transform = `translate(${z.x}px, ${z.y + dy}px)`;
  klatka.style.transform = `scale(${sx * z.kier}, ${sy})`;
  dymekNaEkranie();
  requestAnimationFrame(krok);
}

// Złapanie, noszenie i rzut. Krótkie naciśnięcie to głaskanie.
klatka.onpointerdown = e => {
  klatka.setPointerCapture(e.pointerId);
  z.chwyt = { x: e.clientX, y: e.clientY, dx: z.x - e.clientX, dy: z.y - e.clientY, slad: [] };
};
klatka.onpointermove = e => {
  const c = z.chwyt;
  if (!c || z.co !== 'trzyma' && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 7) return;
  z.co = 'trzyma';
  z.dymek.hidden = true;
  z.x = e.clientX + c.dx;
  z.y = e.clientY + c.dy;
  c.slad.push([e.timeStamp, e.clientX, e.clientY]);
  c.slad = c.slad.filter(p => e.timeStamp - p[0] < 90);
};
klatka.onpointerup = klatka.onpointercancel = () => {
  const c = z.chwyt;
  z.chwyt = null;
  if (z.co !== 'trzyma') return;
  const [a, b] = [c.slad[0], c.slad.at(-1)], t = Math.max(.016, (b[0] - a[0]) / 1000), v = i => Math.max(-1600, Math.min(1600, (b[i] - a[i]) / t));
  Object.assign(z, { co: 'spada', vx: v(1), vy: v(2), rzut: performance.now() });
};
klatka.onclick = () => {
  if (performance.now() - z.rzut < 200) return;
  if (z.co === 'spada') { serca(); mow(); } else glaszcz(); // w locie cieszy się bez zatrzymywania
};

function podpiszSiad() {
  $('#siad [lang=pl]').textContent = z.slucha ? 'Możesz iść!' : 'Siad!';
  $('#siad [lang=en]').textContent = z.slucha ? 'Go play!' : 'Sit!';
}
$('#siad').onclick = () => {
  z.slucha = !z.slucha;
  if (z.co !== 'spada') Object.assign(z, z.slucha && !z.dol ? { co: 'siedzi', do: Infinity } : { co: 'idzie', do: performance.now() + 6000 });
  podpiszSiad();
  obrazki();
  // Po „Możesz iść!” film gra dalej tylko wtedy, gdy grał przed „Siad!”.
  if (z.slucha) { kino.przedtem = kino.chce; kino.chce = false; gracja.pause(); zamknijYT(); } else kino.chce = kino.przedtem ?? kino.chce;
  film();
};

// ---------- Stado do wyboru ----------
$('#stado').append(...KOLEJNOSC.map(i => {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<i style="--x:${i % 7 / 6 * 100}%;--y:${Math.floor(i / 7) / 6 * 100}%"></i><span></span>`;
  b.onclick = () => { const r = b.getBoundingClientRect(); wybierz(i, Math.max(90, Math.min(innerWidth - 90, r.left + r.width / 2))); };
  return b;
}));

$('#wszystkie').onclick = e => { $('#stado').classList.add('wszystkie'); e.currentTarget.remove(); $(`#stado button:nth-child(${waski ? 13 : 17})`).focus(); };

// ---------- Rozmowy z programu ----------
const ROZMOWY = [
  ['pies', 'kot', 'Ludzie mówią, że żyjemy jak pies z kotem!', 'Bzdura. Ja żyję, ty hałasujesz.', 'People say we fight like cats and dogs!', "Nonsense. I don't fight. You just make noise."],
  ['mysz', 'slon', 'Podobno słonie boją się myszy. Pip!', 'Tru! Nie boję się! Ja tylko dostojnie wskoczyłem na krzesło!', 'They say elephants are scared of mice. Pip!', "Toot! I'm not! I merely leapt onto the chair with dignity!"],
  ['pandka', 'pingwin', 'Zjedźmy z zaspy! Moja kita będzie sankami.', 'Frak zniesie wszystko. Byle nikt nie robił zdjęć.', "Let's slide down the snowdrift! My tail will be the sled.", 'A tailcoat can survive anything. As long as nobody takes photos.'],
];
function rozmowy() {
  $('.rozmowy').replaceChildren(...ROZMOWY.map(([a, b, ...t]) => {
    const d = document.createElement('div');
    d.className = 'rozmowa';
    d.innerHTML = `<p class="dymek"></p><p class="dymek"></p><div class="klatka" style="--z:url(zwierzaki/${a}.webp)"></div><div class="klatka" style="--z:url(zwierzaki/${b}.webp)"></div>`;
    d.querySelectorAll('.dymek').forEach((p, i) => p.textContent = t[i + (pl() ? 0 : 2)]);
    return d;
  }));
}

// ---------- Domek rysuje się, gdy go widać, a kot wchodzi do środka ----------
const kartka = $('.kartka'), kot = $('.klatka', kartka);
kartka.querySelectorAll('path').forEach((p, i) => p.style.setProperty('--n', i));
new IntersectionObserver(([w], o) => {
  if (!w.isIntersecting) return;
  o.disconnect();
  kartka.classList.add('widac');
  if (spokoj) return;
  kot.style.setProperty('--k', STOI);
  setTimeout(() => {
    kot.animate([{ translate: '-170% 0' }, { translate: '0 0' }], { duration: 1500, easing: 'linear' }).onfinish = () => { clearInterval(t); kot.style.setProperty('--k', SIEDZI); };
    let n = 0;
    const t = setInterval(() => kot.style.setProperty('--k', n++ % 8), 85);
  }, 2100);
  kot.animate([{ translate: '-170% 0' }, { translate: '-170% 0' }], 2100);
}, { threshold: .55 }).observe(kartka);

// ---------- Ruszające się obrazki: wczytują się dopiero blisko ekranu, a „Siad!” zatrzymuje także je ----------
function obrazki() {
  document.querySelectorAll('.rusza').forEach(o => {
    const [plik, w, h] = waski ? [o.dataset.plik + '-tel', 1000, 1076] : [o.dataset.plik, 2144, 576];
    const adres = `obrazki/${plik}${z.slucha || !o.blisko ? '-stoi.webp' : o.bezAvif ? '.webp' : '.avif'}`;
    o.onerror = () => { if (!o.bezAvif) { o.bezAvif = true; obrazki(); } }; // starsza przeglądarka nie zna AVIF
    if (o.getAttribute('src') !== adres) Object.assign(o, { width: w, height: h, src: adres });
  });
}
const blisko = new IntersectionObserver(w => { w.forEach(x => x.target.blisko = x.isIntersecting); obrazki(); }, { rootMargin: '200px' });
document.querySelectorAll('.rusza').forEach(o => blisko.observe(o));

// ---------- Film: bez dźwięku, gra tylko wtedy, gdy go widać ----------
const kino = $('#pokaz video');
kino.chce = !spokoj && !navigator.connection?.saveData;
function film() {
  const r = $('#pokaz iframe');
  if (r && r.lang !== html.lang) return zamknijYT(); // inny język to inny film na YouTube
  const adres = `film/film1-${waski ? 'telefon' : 'komputer'}-${html.lang}`;
  const t = kino.currentTime;
  if (!kino.src.endsWith(adres + '.mp4')) Object.assign(kino, { width: waski ? 864 : 1920, height: 1080, poster: adres + '.webp', src: adres + '.mp4', currentTime: t }); // inny język albo obrót telefonu: ta sama chwila filmu
  // Telefon oszczędzający baterię nie pozwala grać samemu: zostaje obrazek i przycisk.
  if (kino.widac && kino.chce && !r) kino.play().catch(b => { if (b.name === 'NotAllowedError') { kino.chce = false; film(); } });
  else kino.pause();
  $('#gra').textContent = kino.chce ? (pl() ? 'Zatrzymaj' : 'Pause') : (pl() ? 'Odtwórz' : 'Play');
  $('#gra').setAttribute('aria-label', $('#gra').textContent + (pl() ? ' film' : ' video'));
  $('#glos').textContent = pl() ? 'Włącz dźwięk' : 'Sound on';
  filmLektora();
}
$('#gra').onclick = () => { kino.przedtem = kino.chce = !kino.chce; film(); };
kino.onclick = $('#gra').onclick;
// Z dźwiękiem gra ten sam film z YouTube, bo tylko tam może być z prawdziwą piosenką. Ładuje się dopiero po kliknięciu.
const YT = { pl: 'Zh6XGXOrZ4s', en: 'dkuMLDWxOGw' };
$('#glos').onclick = () => {
  const id = YT[html.lang], r = document.createElement('iframe');
  gracja.pause();
  Object.assign(r, { lang: html.lang, title: pl() ? 'Film z piosenką na YouTube' : 'Video with the song on YouTube', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', referrerPolicy: 'strict-origin-when-cross-origin',
    src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&loop=1&playlist=${id}&enablejsapi=1&hl=${html.lang}` });
  $('#pokaz .kino').append(r);
  film();
  r.focus();
  // Poza ekranem milknie, tak jak film bez dźwięku.
  r.oko = new IntersectionObserver(([w]) => { r.widac = w.isIntersecting; if (!r.widac) r.contentWindow?.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*'); seans(); }, { threshold: .35 });
  r.oko.observe(r);
};
function zamknijYT() {
  const r = $('#pokaz iframe');
  if (!r) return;
  r.oko.disconnect();
  r.remove();
  seans();
  film();
}
new IntersectionObserver(([w]) => { kino.widac = w.isIntersecting; film(); }, { threshold: .35 }).observe(kino);

// ---------- Film z lektorem: rusza dopiero po kliknięciu, od razu z dźwiękiem ----------
const gracja = $('#lektor video');
function filmLektora() {
  const adres = `film/film2-${waski ? 'telefon' : 'komputer'}-${html.lang}`;
  // Obrót telefonu w trakcie oglądania nie przerywa filmu; inny język zaczyna od początku, bo lektor mówi co innego.
  if (gracja.src.endsWith(adres + '.mp4') || (gracja.currentTime || !gracja.paused) && gracja.src.endsWith(`-${html.lang}.mp4`)) return;
  Object.assign(gracja, { width: waski ? 720 : 1920, height: waski ? 1280 : 1080, poster: adres + '.webp', src: adres + '.mp4', controls: false });
  $('#obejrzyj').hidden = false;
}
$('#obejrzyj').onclick = () => { gracja.controls = true; $('#obejrzyj').hidden = true; gracja.play().catch(() => {}); gracja.focus(); };
gracja.onclick = () => { if (!gracja.controls) $('#obejrzyj').onclick(); };
// Podczas filmu zwierzak ze strony schodzi z ekranu, żeby nie stać na napisach i pasku odtwarzania.
const seans = () => document.body.classList.toggle('seans', !gracja.paused || !!$('#pokaz iframe')?.widac);
gracja.onpause = gracja.onemptied = seans;
gracja.onplay = () => { seans(); zamknijYT(); }; // dwa filmy nie grają naraz z dźwiękiem

// ---------- Pobieranie: na Windowsie mówi, co dalej, a na telefonie wysyła link na komputer ----------
const POBIERZ = document.querySelectorAll('.pobierz');
if (/Windows/.test(navigator.userAgent)) {
  POBIERZ.forEach(a => a.addEventListener('click', () => setTimeout(() => $('#po').showModal(), 400)));
} else {
  const ADRES = 'pulpet-app.github.io', opis = (o, p, e) => o.innerHTML = `<span lang="pl">${p}</span><span lang="en">${e}</span>`;
  POBIERZ.forEach(a => {
    opis(a, 'Wyślij na mój komputer', 'Send it to my laptop');
    Object.assign(a.dataset, { goatcounterClick: 'wyslij-na-komputer', goatcounterTitle: 'Wyślij na mój komputer' }); // nic się tu nie pobiera, więc licznik też ma to wiedzieć
    const pod = document.createElement('p');
    pod.className = 'na-komputer';
    pod.setAttribute('role', 'status');
    opis(pod, `Działa na Windows 11. Wyślij sobie link mailem albo wpisz na komputerze <b>${ADRES}</b>`, `It runs on Windows 11. Email yourself the link, or type <b>${ADRES}</b> on your laptop`);
    a.after(pod);
    a.onclick = async e => {
      e.preventDefault();
      const url = location.origin + location.pathname + (pl() ? 'pl/' : ''), // /pl/ ma polski podgląd linku
         text = pl() ? 'Zwierzak na mój pulpit! Otwórz na komputerze z Windows 11:' : 'Desktop pet for my laptop! Open this on your Windows 11 laptop:';
      if (navigator.share) {
        try {
          await navigator.share({ title: 'PulPet', text, url });
          return opis(pod, 'Gotowe? Otwórz link na laptopie i kliknij Pobierz. Zwierzak już czeka.', 'Done? Open the link on your laptop and hit Download. Your pet will be waiting.');
        } catch (b) { if (b.name === 'AbortError') return; }
      }
      try {
        await navigator.clipboard.writeText(`${text} ${url}`);
        opis(pod, 'Link skopiowany! Wklej go w mailu do siebie.', 'Link copied! Now paste it in an email to yourself.');
      } catch {
        opis(pod, `Udostępnianie się nie otworzyło. Zrób zrzut ekranu i wpisz na laptopie <b>${ADRES}</b>`, `Sharing didn't open. Take a screenshot and type this on your laptop: <b>${ADRES}</b>`);
      }
    };
  });
}
$('#po').onclick = e => { if (e.target.closest('a')) $('#po').close(); };
// Szczegóły ligi są zwinięte, a na telefonie także bezpieczeństwo; link prowadzący do sekcji je rozwija.
const rozwin = h => { if (h === '#liga' || h === '#bezpieczne' && innerWidth > 820) $(h + ' details').open = true; };
if (innerWidth <= 820) $('#bezpieczne details').open = false;
rozwin(location.hash);
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) rozwin(a.hash); });

// ---------- Start ----------
jezyk(html.lang);
podpiszSiad();
rozmowy();
document.fonts.ready.then(() => {
  mierz();
  wybierz(0, napisL + innerWidth * .2);
  obrazki();
  film();
  addEventListener('resize', () => { mierz(); obrazki(); film(); });
  requestAnimationFrame(krok);
});
