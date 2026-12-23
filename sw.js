/* NeshamaGazine app: always loads the newest site from the internet; nothing is saved on the device.
   If there is no internet, it shows a small "you're offline" page. */
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function(e){
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(function(){
    return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>NeshamaGazine</title><body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f5e4cc;color:#12294a;font:600 18px system-ui;text-align:center;padding:20px"><div><div style="font:800 28px Georgia,serif;margin-bottom:8px">NeshamaGazine</div>You\'re offline. Connect to the internet and try again.</div>', { headers: { 'Content-Type': 'text/html' } });
  }));
});
