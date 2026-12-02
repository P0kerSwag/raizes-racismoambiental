'use strict';
// Progressive enhancement: content and navigation work without JavaScript.
document.documentElement.classList.add('js');
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navegacao');
const menuIcon = menuButton?.querySelector('span');
function closeMenu() {
  navigation?.classList.remove('is-open');
  menuButton?.setAttribute('aria-expanded', 'false');
  if (menuIcon) menuIcon.textContent = '☰';
}
menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
  if (menuIcon) menuIcon.textContent = open ? '✕' : '☰';
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) closeMenu();
});
const mobile = matchMedia('(max-width: 768px)');
mobile.addEventListener('change', closeMenu);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.querySelector('.reading-progress');
let framePending = false;
function updateProgress() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  const amount = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
  if (progress) progress.style.transform = `scaleX(${amount})`;
  framePending = false;
}
function queueProgress() {
  if (!framePending) { framePending = true; requestAnimationFrame(updateProgress); }
}
addEventListener('scroll', queueProgress, { passive: true });
addEventListener('resize', queueProgress);
addEventListener('load', queueProgress);
updateProgress();
// One focal scroll sequence: the statistic enters as an editorial spread.
// Elements remain visible by default, even if the observer or script fails.
const animations = new Set();
function play(element, keyframes, options) {
  if (reducedMotion.matches || !element.animate) return;
  const animation = element.animate(keyframes, options);
  animations.add(animation);
  animation.finished.then(() => animations.delete(animation)).catch(() => animations.delete(animation));
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      if (element.matches('[data-reveal="focus"]')) {
        play(element.querySelector('.focus-heading'), [{ opacity: .6, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' });
        play(element.querySelector('.stat'), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 750, easing: 'cubic-bezier(.16,1,.3,1)' });
      } else {
        play(element, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
      observer.unobserve(element);
    });
  }, { threshold: .15 });
  document.querySelectorAll('[data-reveal], [data-bar]').forEach(element => observer.observe(element));
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) animations.forEach(animation => animation.cancel());
});
const checks = [...document.querySelectorAll('.checklist input')];
const checkStatus = document.querySelector('.check-status');
function updateChecklist() {
  if (!checkStatus) return;
  const count = checks.filter(input => input.checked).length;
  checkStatus.textContent = count === checks.length
    ? '5 de 5 etapas marcadas. Seu roteiro está pronto para a conversa!'
    : `${count} de 5 etapas marcadas`;
}
checks.forEach(input => input.addEventListener('change', updateChecklist));
document.querySelector('#reset-checklist')?.addEventListener('click', () => {
  checks.forEach(input => { input.checked = false; });
  updateChecklist();
});
updateChecklist();
// Armazenamento local: nenhuma marcação sai deste navegador.
const storageKey = 'raizes:roteiro:v1';
function persistChecks() { try { localStorage.setItem(storageKey, JSON.stringify(checks.map(c => c.checked))); } catch { /* Bloqueado: permanece funcional nesta visita. */ } }
if (checks.length) {
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || 'null'); if (Array.isArray(saved)) checks.forEach((c, i) => { c.checked = saved[i] === true; }); } catch { /* Conteúdo inválido não impede o roteiro. */ }
  checks.forEach(c => c.addEventListener('change', persistChecks));
  document.querySelector('#reset-checklist')?.addEventListener('click', persistChecks);
  updateChecklist();
}
document.querySelectorAll('.js-only').forEach(el => { el.hidden = false; });
document.querySelectorAll('[data-print]').forEach(b => b.addEventListener('click', () => window.print()));
document.querySelector('#download-route')?.addEventListener('click', () => {
  const text = ['RAÍZES — ROTEIRO DE INVESTIGAÇÃO', `Data: ${new Date().toLocaleDateString('pt-BR')}`, 'Nome do grupo: __________________________________', '', ...checks.map(c => `${c.checked ? '[X]' : '[ ]'} ${c.closest('label').innerText.trim()}`)].join('\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'raizes-roteiro.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
document.querySelectorAll('[data-print-role]').forEach(b => b.addEventListener('click', () => {
  const target = document.getElementById(b.dataset.printRole); target.classList.add('print-target'); document.body.classList.add('print-one');
  const cleanup = () => { target.classList.remove('print-target'); document.body.classList.remove('print-one'); b.focus(); };
  window.addEventListener('afterprint', cleanup, { once: true }); window.print();
}));
// Texto seguro vindo da curadoria JSON, sem execução de HTML.
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeURL(value) { try { const u = new URL(value, location.href); return ['http:', 'https:'].includes(u.protocol) ? u.href : '#'; } catch { return '#'; } }
function snapshotData(file) {
  try {
    const element = [...document.querySelectorAll('script[data-snapshot]')].find(el => el.dataset.snapshot === file);
    const data = element ? JSON.parse(element.textContent) : null;
    return Array.isArray(data) ? data : null;
  } catch { return null; }
}
async function readData(file) {
  const fallback = snapshotData(file);
  if (location.protocol === 'file:' && fallback) return fallback;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`data/${file}`, {signal: controller.signal});
    if (!response.ok) throw new Error('Dados indisponíveis');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Formato inválido');
    return data;
  } catch (error) {
    if (fallback) return fallback;
    throw error;
  } finally { clearTimeout(timer); }
}
const sourceLink = item => `<a href="${escapeHTML(safeURL(item.url))}">${escapeHTML(item.fonte)}</a>`;
const caseImageMarkup = c => {
  if (!c.imagem) return '';
  const imageUrl = escapeHTML(safeURL(c.imagem.url));
  const sourceUrl = escapeHTML(safeURL(c.imagem.fonteUrl));
  return `<figure class="case-image"><img src="${imageUrl}" alt="${escapeHTML(c.imagem.alt)}" loading="lazy"><figcaption>${escapeHTML(c.imagem.credit)} <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">Fonte e detalhes</a>.</figcaption></figure>`;
};
function reportDataError(target) { if (target) target.textContent = 'Não foi possível atualizar a curadoria JSON. O conteúdo editorial abaixo continua disponível. Use uma hospedagem estática para carregar os dados.'; }
const caseContainer = document.querySelector('[data-json="casos.json"]');
if (caseContainer) readData('casos.json').then(data => {
  // Atualiza os campos das fichas sem substituir a estrutura acessível.
  caseContainer.innerHTML = data.map(c => `<article class="learning-card" id="${escapeHTML(c.id)}"><h2>${escapeHTML(c.nome)}</h2><p class="lead">${escapeHTML(c.resumo)}</p>${caseImageMarkup(c)}<h3>Contexto territorial e racial</h3><p>${escapeHTML(c.contexto)}</p><h3>Linha do tempo</h3><ul>${c.linha.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ul><h3>Pontos em disputa e perguntas abertas</h3><p>${escapeHTML(c.disputa)}</p><h3>Cuidados ao falar deste caso</h3><p>${escapeHTML(c.cuidados)}</p><p class="source-note">${sourceLink(c)}. Acesso: 19/10/2026.</p></article>`).join('');
}).catch(() => {});
const eventContainer = document.querySelector('#eventos');
function filterEvents() {
  const value = document.querySelector('#tipo-evento').value; let count = 0;
  eventContainer.querySelectorAll('details').forEach(el => { el.hidden = !!value && el.dataset.tipo !== value; if (!el.hidden) count++; });
  document.querySelector('#event-status').textContent = `${count} evento(s) nesta seleção.`;
}
if (eventContainer) {
  document.querySelector('#tipo-evento').addEventListener('change', filterEvents);
  readData('eventos.json').then(data => {
    eventContainer.innerHTML = data.map(x => `<details data-tipo="${escapeHTML(x.tipo)}"><summary>${escapeHTML(x.data)} · ${escapeHTML(x.titulo)}</summary><div class="detail-body"><p>${escapeHTML(x.resumo)}</p><p>Tipo: ${escapeHTML(x.tipo)}.</p>${sourceLink(x)}<p class="source-note">Acesso: 19/10/2026.</p></div></details>`).join(''); filterEvents();
  }).catch(() => reportDataError(document.querySelector('#event-status')));
}
// Initialization is immediate. Network JSON only refreshes the available snapshot.
const serviceSelect = document.querySelector('#service');
if (serviceSelect) {
  let serviceData = snapshotData('saneamento.json');
  const chart = document.querySelector('#chart');
  const status = document.querySelector('#chart-status');
  const rows = chart.parentElement.querySelector('tbody');
  function renderService() {
    const d = serviceData?.find(item => item.id === serviceSelect.value);
    const title = d?.rotulo || serviceSelect.selectedOptions[0].textContent;
    const confirmed = d?.status === 'Confirmado' && typeof d.valor === 'number' && Number.isFinite(d.valor) && d.valor >= 0 && d.valor <= 100;
    const label = `${title}: ${confirmed ? d.valor.toLocaleString('pt-BR') + '%' : 'A verificar'}`;
    chart.setAttribute('aria-label', label);
    chart.innerHTML = confirmed
      ? `<p class="chart-selected-label">${escapeHTML(title)}</p><svg viewBox="0 0 500 80" aria-hidden="true"><rect width="500" height="25" y="10" fill="#cdcfc1"/><rect width="${d.valor * 5}" height="25" y="10" fill="#a4472f"/><text x="0" y="65" fill="#173c32">${escapeHTML(d.valor.toLocaleString('pt-BR'))}%</text></svg>`
      : `<div class="chart-pending"><strong>${escapeHTML(title)}</strong><p>A verificar — o percentual deste serviço ainda não foi confirmado neste recorte. Nenhuma barra é exibida; isso não significa zero.</p></div>`;
    status.textContent = label;
    if (serviceData) rows.innerHTML = serviceData.map(item => {
      const hasValue = item.status === 'Confirmado' && typeof item.valor === 'number' && Number.isFinite(item.valor) && item.valor >= 0 && item.valor <= 100;
      return `<tr${item.id === serviceSelect.value ? ' class="selected-indicator"' : ''}><th scope="row">${escapeHTML(item.rotulo)}</th><td>${hasValue ? escapeHTML(item.valor.toLocaleString('pt-BR')) + '%' : 'A verificar'}</td></tr>`;
    }).join('');
  }
  serviceSelect.addEventListener('change', renderService);
  renderService();
  readData('saneamento.json').then(data => { serviceData = data; renderService(); }).catch(() => {
    document.querySelector('#chart-data-status').textContent = 'Não foi possível atualizar os dados. Os indicadores desta edição continuam disponíveis.';
  });
}
// Local cartography and case data work without CDN, network or an HTTP server.
let map, markers, tileController, leafletPromise, embed;
let mapData = snapshotData('casos.json') || [];
const mapList = document.querySelector('#map-list');
const localMap = document.querySelector('#local-map');
const externalExamples = [
  {name:'Vila do Conde, Barcarena (PA)',state:'PA',lat:-1.55,lon:-48.75,url:'https://mapadeconflitos.ensp.fiocruz.br/conflito/pa-mineracao-de-caulim-contamina-recursos-hidricos-e-compromete-a-subsistencia-de-comunidades-da-vila-do-conde-em-barcarena/',summary:'Contaminacao de recursos hidricos e impactos sobre comunidades locais.'},
  {name:'Piquia de Baixo, Acailandia (MA)',state:'MA',lat:-4.95,lon:-47.5,url:'https://mapadeconflitos.ensp.fiocruz.br/conflito/ma-industria-guseira-contaminacao-da-agua-falta-de-seguranca-e-condicoes-improprias-a-vida-e-a-saude-dos-moradores-do-distrito-industrial-de-pequia-acailandia/',summary:'Poluicao da agua e do ar relacionada a atividade siderurgica.'},
  {name:'Ilha de Mare, Salvador (BA)',state:'BA',lat:-12.78,lon:-38.52,url:'https://mapadeconflitos.ensp.fiocruz.br/conflito/ba-comunidade-da-ilha-da-mare-com-apoio-de-movimentos-sociais-e-entidades-publicas-luta-para-afirmar-identidade-titular-territorios-quilombolas-e-combater-praticas-de-racismo-e-degradacao-ambient/',summary:'Comunidades quilombolas e pesqueiras enfrentam poluicao e disputas territoriais.'},
  {name:'Paracatu (MG)',state:'MG',lat:-17.22,lon:-46.87,url:'https://mapadeconflitos.ensp.fiocruz.br/conflito/mg-poluicao-ambiental-grave-e-persistente-exposicao-cronica-ao-arsenio-e-outras-substancias-toxicas-alem-de-expulsao-de-comunidades-tradicionais-sao-algumas-das-consequencias-da-extracao-de-ouro/',summary:'Mineracao de ouro, exposicao a poluentes e impactos sobre comunidades quilombolas.'}
];

const svgNS = 'http://www.w3.org/2000/svg';
function selectedCases() {
  const type = document.querySelector('#tipo-mapa').value, state = document.querySelector('#estado-mapa').value;
  return mapData.filter(c => (!type || c.tipos.includes(type)) && (!state || c.estado.split('/').includes(state)));
}
function renderLocalPoints(selected) {
  const group = document.querySelector('#local-map-points');
  group.replaceChildren();
  selected.forEach(c => {
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) return;
    const x = (c.lon + 75) * 15, y = (6 - c.lat) * 15;
    const a = document.createElementNS(svgNS, 'a');
    a.setAttribute('href', `casos.html#${encodeURIComponent(c.id)}`);
    a.setAttribute('data-case-id', c.id);
    a.setAttribute('aria-label', `${c.nome}: ler ficha`);
    const title = document.createElementNS(svgNS, 'title'); title.textContent = c.nome;
    const dot = document.createElementNS(svgNS, 'circle'); dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', 9);
    const text = document.createElementNS(svgNS, 'text'); text.setAttribute('x', x + 14); text.setAttribute('y', y + 5); text.textContent = c.estado;
    a.append(title, dot, text); group.append(a);
  });
}
function filterMap() {
  const selected = selectedCases();
  mapList.innerHTML = selected.map(c => `<li data-state="${escapeHTML(c.estado)}" data-types="${escapeHTML(c.tipos.join(' '))}"><h2><a href="casos.html#${escapeHTML(c.id)}">${escapeHTML(c.nome)}</a></h2><p>${escapeHTML(c.estado)} · ${escapeHTML(c.tipos.join(', '))}. ${escapeHTML(c.resumo)}</p><p class="source-note">${escapeHTML(c.coordenadas)}. ${sourceLink(c)}. Acesso: 19/10/2026.</p></li>`).join('');
  document.querySelector('#map-status').textContent = selected.length
    ? `${selected.length} caso(s) nesta seleção. Pontos aproximados, sem delimitação de risco.`
    : 'Nenhum caso nesta seleção. Experimente outro estado ou tipo de conflito.';
  renderLocalPoints(selected);
  if (embed && !embed.hidden) embed.src = embedURL(selected);
  if (map && markers) {
    markers.clearLayers();
    selected.forEach(c => {
      if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) return;
      const popup = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = c.nome;
      const paragraph = document.createElement('p'); paragraph.textContent = `${c.tipos.join(', ')}. ${c.resumo}`;
      const source = document.createElement('a'); source.href = safeURL(c.url); source.textContent = c.fonte;
      const link = document.createElement('a'); link.href = `casos.html#${encodeURIComponent(c.id)}`; link.textContent = 'Ler ficha completa';
      popup.append(title, paragraph, source, document.createElement('br'), link);
      L.circleMarker([c.lat, c.lon], {radius: 9, color: '#173c32', fillColor: '#a4472f', fillOpacity: 1}).addTo(markers).bindPopup(popup);
    });
    externalExamples.forEach(c => {
      const popup = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = `${c.name} - demonstracao externa`;
      const paragraph = document.createElement('p'); paragraph.textContent = c.summary;
      const source = document.createElement('a'); source.href = safeURL(c.url); source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = 'Abrir pagina da Fiocruz (site externo)';
      popup.append(title, paragraph, source);
      L.circleMarker([c.lat,c.lon], {radius:9, color:'#593879', fillColor:'#755194', fillOpacity:1}).addTo(markers).bindPopup(popup);
    });
    const points = [...selected, ...externalExamples].filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon)).map(c => [c.lat,c.lon]);
    if (points.length) map.fitBounds(points, {padding:[35,35], maxZoom:8});
    else map.setView([-15,-48],4);
  }
}
function showLocalMap(message) {
  const failed = message !== undefined; // sem mensagem = o visitante escolheu voltar ao mapa local
  message = message ?? 'Mapa local ativo. Os filtros e as fichas continuam disponíveis.';
  tileController?.abort();
  tileController = undefined;
  if (map) { map.remove(); map = undefined; markers = undefined; }
  if (embed) { embed.remove(); embed = undefined; }
  document.querySelector('#map').hidden = true;
  localMap.hidden = false;
  const button = document.querySelector('#load-map'); button.disabled = false; button.hidden = false; button.textContent = 'Ativar mapa online (OpenStreetMap)';
  document.querySelector('#use-local-map').hidden = true;
  const status = document.querySelector('#map-network-status');
  status.textContent = message;
  if (failed) {
    // Alternativa sem incorporar: abre o site do OpenStreetMap só se o visitante clicar.
    const link = document.createElement('a');
    link.href = 'https://www.openstreetmap.org/#map=4/-14.24/-51.93'; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = 'Abrir o OpenStreetMap em outra aba';
    status.append(' ', link);
  }
}
// Sem hospedagem (file://), o OpenStreetMap recusa tiles pedidos pela página. O mapa incorporado do próprio site do
// OpenStreetMap funciona sem chave e sem Referer, mas aceita um único marcador e não permite desenhar os demais pontos.
function embedURL(selected) {
  const pts = selected.filter(c => Number.isFinite(c.lat) && Number.isFinite(c.lon));
  let west = -74, south = -34, east = -34, north = 6, marker = '';
  if (pts.length) {
    const pad = pts.length === 1 ? 1.5 : 2, lats = pts.map(c => c.lat), lons = pts.map(c => c.lon);
    west = Math.min(...lons) - pad; east = Math.max(...lons) + pad; south = Math.min(...lats) - pad; north = Math.max(...lats) + pad;
    if (pts.length === 1) marker = `&marker=${pts[0].lat}%2C${pts[0].lon}`;
  }
  return `https://www.openstreetmap.org/export/embed.html?bbox=${[west, south, east, north].join('%2C')}&layer=mapnik${marker}`;
}
function showEmbed() {
  localMap.hidden = true;
  if (!embed) {
    embed = document.createElement('iframe'); embed.id = 'embed-map';
    embed.title = 'Mapa online do OpenStreetMap, na região dos casos selecionados';
    embed.referrerPolicy = 'strict-origin-when-cross-origin';
    document.querySelector('#map').before(embed);
  }
  embed.hidden = false; embed.src = embedURL(selectedCases());
  document.querySelector('#load-map').hidden = true; document.querySelector('#use-local-map').hidden = false;
  document.querySelector('#map-network-status').textContent = 'Mapa online do OpenStreetMap ativo. Com o site aberto direto do computador, ele mostra a região dos casos selecionados e um marcador quando há só um caso; todos os pontos continuam no mapa local e na lista abaixo.';
}
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  if (leafletPromise) return leafletPromise;
  const cssSRI = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=', jsSRI = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
  // Mesmo arquivo Leaflet 1.9.4 em duas origens: se a primeira falhar, tenta a segunda (o SRI continua valendo).
  const bases = ['https://unpkg.com/leaflet@1.9.4/dist/', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/'];
  function asset(tag, url, integrity) {
    return new Promise((resolve,reject) => {
      const el = document.createElement(tag);
      const timer = setTimeout(() => { el.remove(); reject(new Error('Tempo de carregamento excedido')); }, 10000);
      if (tag === 'link') { el.rel = 'stylesheet'; el.href = url; } else el.src = url;
      el.integrity = integrity; el.crossOrigin = 'anonymous';
      el.onload = () => { clearTimeout(timer); resolve(); };
      el.onerror = () => { clearTimeout(timer); el.remove(); reject(new Error('CDN indisponível')); };
      document.head.append(el);
    });
  }
  leafletPromise = (async () => {
    let lastError;
    for (const base of bases) {
      try {
        await Promise.all([asset('link', base + 'leaflet.css', cssSRI), asset('script', base + 'leaflet.js', jsSRI)]);
        if (!window.L) throw new Error('Leaflet não inicializou');
        return;
      } catch (error) {
        lastError = error;
        document.querySelectorAll('link[href^="' + base + '"],script[src^="' + base + '"]').forEach(el => el.remove());
      }
    }
    throw lastError;
  })().catch(error => { leafletPromise = undefined; throw error; });
  return leafletPromise;
}
if (mapList) {
  document.querySelectorAll('#tipo-mapa,#estado-mapa').forEach(s => s.addEventListener('change', filterMap));
  filterMap();
  readData('casos.json').then(data => { mapData = data; filterMap(); }).catch(() => {});
  document.querySelector('#use-local-map').addEventListener('click', () => { showLocalMap(); document.querySelector('#load-map').focus(); });
  document.querySelector('#load-map').addEventListener('click', async event => {
    // Hospedado (http/https): Leaflet com tiles oficiais do OpenStreetMap. Aberto direto do computador (file://): mapa incorporado.
    if (!['http:','https:'].includes(location.protocol)) { showEmbed(); return; }
    const b = event.currentTarget; b.disabled = true; b.textContent = 'Carregando mapa online…';
    try {
      await loadLeaflet();
      localMap.hidden = true;
      const el = document.querySelector('#map'); el.hidden = false;
      map = L.map(el).setView([-15,-48],4); tileController = new AbortController();
      const controller = tileController;
      // Valida o status HTTP antes de exibir a imagem: um PNG devolvido com 403 nunca é desenhado.
      // Falhas isoladas de tile não derrubam o mapa; a base local volta apenas se nenhum tile carregar.
      let tilesOk = 0, tilesFail = 0;
      const giveUp = setTimeout(() => { if (!tilesOk && !controller.signal.aborted) showLocalMap('O mapa online demorou a responder. O mapa local continua disponível.'); }, 12000);
      controller.signal.addEventListener('abort', () => clearTimeout(giveUp), {once:true});
      const CheckedTiles = L.TileLayer.extend({
        createTile(coords, done) {
          const tile = document.createElement('img'); tile.alt = ''; tile.setAttribute('role','presentation');
          let objectURL;
          const release = () => { if (objectURL) { URL.revokeObjectURL(objectURL); objectURL = undefined; } };
          const fail = () => {
            release();
            if (controller.signal.aborted) return;
            tilesFail++;
            if (!tilesOk && tilesFail >= 4) showLocalMap('O mapa online está bloqueado ou indisponível. A base local mantém os casos e filtros funcionando.');
            else done(new Error('Tile indisponível'), tile);
          };
          controller.signal.addEventListener('abort', release, {once:true});
          fetch(this.getTileUrl(coords), {signal:controller.signal, referrerPolicy:'strict-origin-when-cross-origin'})
            .then(response => {
              if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error('Base cartográfica indisponível');
              return response.blob();
            }).then(blob => {
              if (controller.signal.aborted) return;
              objectURL = URL.createObjectURL(blob);
              tile.onload = () => { release(); tilesOk++; clearTimeout(giveUp); done(null,tile); };
              tile.onerror = fail;
              tile.src = objectURL;
            }).catch(fail);
          return tile;
        }
      });
      new CheckedTiles('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom:18, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      markers = L.layerGroup().addTo(map); filterMap();
      b.hidden = true; document.querySelector('#use-local-map').hidden = false;
      document.querySelector('#map-network-status').textContent = 'Mapa online ativo. Se o serviço falhar, a base local será restaurada.';
    } catch { showLocalMap('Não foi possível carregar o mapa online. A base local mantém os casos e filtros funcionando.'); }
  });
}
// Formulários de participação (enviar-caso.html e experiencia.html): validam no navegador e entregam pelo
// canal configurado em data-endpoint / data-email. Sem canal, geram um texto para copiar ou baixar.
// Nada é gravado neste site. Rótulos, obrigatoriedade e tipos vêm do próprio HTML do formulário.
const caseForm = document.querySelector('form.case-form');
if (caseForm) {
  caseForm.hidden = false;
  const statusEl = document.querySelector('#form-status'), fallback = document.querySelector('#form-fallback'), fallbackText = document.querySelector('#form-texto');
  const personalData = [/[\w.+-]+@[\w-]+\.[\w.-]+/, /\(\d{2}\)\s?9?\d{4}[-\s]?\d{4}/, /\b\d{2}\s?9\d{4}[-\s]?\d{4}\b/, /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/];
  const fields = () => [...caseForm.elements].filter(el => el.name && el.name !== 'site' && el.type !== 'submit' && el.type !== 'reset' && el.type !== 'button');
  const labelOf = el => el.dataset.label || (caseForm.querySelector(`label[for="${el.id}"]`)?.firstChild?.textContent || el.name).replace(/\s*\*\s*$/, '').trim();
  const valueOf = el => el.type === 'checkbox' ? (el.checked ? 'Sim' : 'Não') : el.value.trim();
  function setError(el, message) {
    const box = caseForm.querySelector('#e-' + el.name);
    if (!box) return;
    box.textContent = message || ''; box.hidden = !message;
    if (message) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  function validate() {
    const problems = [];
    fields().forEach(el => {
      const v = valueOf(el); let message = '';
      if (el.type === 'checkbox') { if (el.required && !el.checked) message = 'Confirme para continuar.'; }
      else if (el.required && !v) message = el.tagName === 'SELECT' ? 'Selecione uma opção.' : 'Preencha este campo.';
      else if (v && el.type === 'url') { let ok = false; try { ok = /^https?:$/.test(new URL(v).protocol); } catch { /* inválida */ } if (!ok) message = 'Use um endereço completo, começando por http:// ou https://.'; }
      else if (v && el.type === 'email') { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) message = 'Esse e-mail parece incompleto.'; }
      else if (v && (el.tagName === 'TEXTAREA' || el.type === 'text') && personalData.some(re => re.test(v))) message = 'Parece haver e-mail, telefone ou CPF neste campo. Remova antes de enviar.';
      setError(el, message); if (message) problems.push(el);
    });
    if (problems.length) { statusEl.textContent = `Revise ${problems.length} campo(s) destacado(s) antes de enviar.`; problems[0].focus(); }
    return !problems.length;
  }
  const collect = () => Object.fromEntries(fields().map(el => [el.name, valueOf(el)]));
  const toText = () => [caseForm.dataset.titulo || 'ENVIO PARA REVISÃO — RAÍZES', ...fields().map(el => `${labelOf(el)}: ${valueOf(el) || '(não informado)'}`), '', 'Este envio não autoriza publicação. O professor deve revisar o material antes de qualquer uso.'].join('\n');
  function showText(message) { fallbackText.value = toText(); fallback.hidden = false; statusEl.textContent = message; }
  caseForm.addEventListener('input', event => { if (event.target.getAttribute('aria-invalid')) setError(event.target, ''); });
  caseForm.addEventListener('reset', () => { caseForm.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid')); caseForm.querySelectorAll('.field-error').forEach(el => { el.hidden = true; el.textContent = ''; }); fallback.hidden = true; statusEl.textContent = ''; });
  caseForm.addEventListener('submit', async event => {
    event.preventDefault(); statusEl.textContent = ''; fallback.hidden = true;
    if (caseForm.elements.site.value) return; // campo-isca preenchido: provável robô
    if (!validate()) return;
    const data = collect(), endpoint = (caseForm.dataset.endpoint || '').trim(), email = (caseForm.dataset.email || '').trim();
    const submit = caseForm.querySelector('[type=submit]');
    if (/^https:\/\//.test(endpoint)) {
      submit.disabled = true; statusEl.textContent = 'Enviando…';
      try {
        const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'}, body: JSON.stringify({...data, enviado_em: new Date().toISOString()})});
        if (!response.ok) throw new Error('HTTP ' + response.status);
        caseForm.reset(); statusEl.textContent = 'Enviado para revisão. Nada é publicado automaticamente.';
      } catch { showText('Não foi possível enviar agora. Seu texto está abaixo: copie ou baixe e entregue ao professor.'); }
      finally { submit.disabled = false; }
    } else if (email) {
      const subject = (caseForm.dataset.assunto || 'Envio para revisão') + (data[caseForm.dataset.campoAssunto] ? ': ' + data[caseForm.dataset.campoAssunto] : '');
      const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(toText())}`;
      if (url.length > 1800) showText('O texto ficou longo demais para abrir o e-mail automaticamente. Copie ou baixe abaixo e envie ao professor.');
      else { statusEl.textContent = 'Abrindo seu programa de e-mail. Confira a mensagem e envie por lá.'; location.href = url; }
    } else showText('Texto pronto. O canal de envio ainda não foi configurado: copie ou baixe e entregue ao professor.');
  });
  document.querySelector('#form-copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(fallbackText.value); statusEl.textContent = 'Texto copiado.'; }
    catch { fallbackText.focus(); fallbackText.select(); statusEl.textContent = 'Selecionamos o texto: use Ctrl+C (ou "Copiar") para copiar.'; }
  });
  document.querySelector('#form-baixar').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob(['\ufeff', fallbackText.value], {type: 'text/plain;charset=utf-8'}));
    const a = document.createElement('a'); a.href = url; a.download = caseForm.dataset.arquivo || 'raizes-envio.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
const mural = document.querySelector('#mural');
if (mural) readData('mural.json').then(data => { if (!data.length) return; mural.innerHTML = data.map(x => `<article class="learning-card"><h2>${escapeHTML(x.titulo)}</h2><p>${escapeHTML(x.texto)}</p><p class="source-note">${sourceLink(x)} · ${escapeHTML(x.data)}. Revisado pelo professor.</p></article>`).join(''); }).catch(() => {});
// Leitura em voz: não iniciada automaticamente; a voz depende do navegador/SO.
if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
  const toolbar = document.querySelector('.audio-toolbar'); toolbar.hidden=false; let chunks=[], index=0, playing=false;
  const status=toolbar.querySelector('.audio-status'), pause=toolbar.querySelector('[data-pause]');
  function stop() { playing=false;speechSynthesis.cancel();status.textContent='Leitura parada.';pause.textContent='Pausar'; }
  function next() { if (!playing || index >= chunks.length) { playing=false;status.textContent='Leitura concluída.';return; } const utterance=new SpeechSynthesisUtterance(chunks[index++]);utterance.lang='pt-BR';utterance.onend=next;utterance.onerror=()=>{playing=false;status.textContent='Não foi possível reproduzir a voz.';};speechSynthesis.speak(utterance); }
  toolbar.querySelector('[data-speak]').addEventListener('click',()=>{ stop();const copy=document.querySelector('main').cloneNode(true);copy.querySelectorAll('.audio-toolbar,button,select,.print-sources,[hidden]').forEach(x=>x.remove());chunks=copy.innerText ? copy.innerText.match(/[\s\S]{1,220}(?:\s|$)|[\s\S]{1,220}/g) : copy.textContent.match(/[\s\S]{1,220}/g);index=0;playing=true;status.textContent='Lendo a página.';next(); });
  pause.addEventListener('click',()=>{if (!playing) return;if (speechSynthesis.paused){speechSynthesis.resume();pause.textContent='Pausar';status.textContent='Lendo a página.';}else{speechSynthesis.pause();pause.textContent='Continuar';status.textContent='Leitura pausada.';}});
  toolbar.querySelector('[data-stop]').addEventListener('click',stop);window.addEventListener('pagehide',()=>speechSynthesis.cancel());
}
