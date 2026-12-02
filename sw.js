// Service worker do app da paróquia (versão premium).
// Páginas: rede primeiro (conteúdo sempre atual), cópia salva se estiver sem internet.
// Arquivos (CSS, JS, fontes, imagens): cópia salva primeiro, rede se faltar.
// Endereços de fora do site (YouTube, Facebook, Restream, mapas) nunca são guardados.
var VERSAO = 'psje-premium-v2';
var BASE = new URL('./', self.location).href;
var SHELL = [
  './',
  'index.html', 'aovivo.html', 'missas.html', 'sacramentos.html', 'batismo.html',
  'cursos.html', 'pastorais.html', 'agenda.html', 'noticias.html', 'ofertas.html',
  'paroquia.html', 'arquidiocese.html', 'contato.html', 'privacidade.html',
  'manifest.webmanifest',
  'assets/css/app.css', 'assets/js/app.js', 'assets/js/config.js',
  'assets/fonts/manrope-latin-wght.woff2', 'assets/fonts/ibm-plex-mono-latin-500.woff2',
  'assets/img/sao-jeronimo-emiliani-vitral-110x128.jpg',
  'assets/img/slider-igreja-psjemiliani-820x469.webp',
  'assets/img/icon-192.png', 'assets/img/icon-512.png',
  'assets/img/icon-maskable-192.png', 'assets/img/icon-maskable-512.png',
  'assets/img/apple-touch-icon.png',
  'assets/img/ilustracoes/aovivo.webp', 'assets/img/ilustracoes/missas.webp',
  'assets/img/ilustracoes/cursos.webp', 'assets/img/ilustracoes/batismo.webp',
  'assets/img/ilustracoes/ofertas.webp', 'assets/img/ilustracoes/arquidiocese.webp',
  'assets/img/ilustracoes/agenda.webp', 'assets/img/ilustracoes/noticias.webp',
  'assets/img/ilustracoes/pastorais.webp'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSAO)
      .then(function (c) { return c.addAll(SHELL.map(function (p) { return new Request(new URL(p, BASE), { cache: 'reload' }); })); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (nomes) {
        return Promise.all(nomes.filter(function (n) { return n !== VERSAO; }).map(function (n) { return caches.delete(n); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function redePrimeiro(req) {
  return fetch(req).then(function (resp) {
    if (resp.ok) {
      var copia = resp.clone();
      caches.open(VERSAO).then(function (c) { c.put(req, copia); });
    }
    return resp;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (salvo) {
      return salvo || caches.match(new URL('index.html', BASE).href);
    });
  });
}

function cachePrimeiro(req) {
  return caches.match(req).then(function (salvo) {
    return salvo || fetch(req).then(function (resp) {
      if (resp.ok) {
        var copia = resp.clone();
        caches.open(VERSAO).then(function (c) { c.put(req, copia); });
      }
      return resp;
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || !req.url.startsWith(BASE)) return;
  if (req.destination === 'iframe') return;
  if (url.pathname.endsWith('/VERSAO.txt')) return;
  var pagina = req.mode === 'navigate' || req.destination === 'document';
  var config = url.pathname.endsWith('/assets/js/config.js');
  e.respondWith(pagina || config ? redePrimeiro(req) : cachePrimeiro(req));
});
