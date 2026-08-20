// Nome e versão do cache da aplicação
const CACHE_NAME = 'gasto-na-foto-v1';

// Ativação do Service Worker
self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(clients.claim());
});

// Intercepta requisições para garantir o carregamento
self.addEventListener('fetch', (event) => {
    event.respondWith(
        fetch(event.request).catch(() => caches.match(event.request))
    );
});