/* NeshamaGazine team chat + voice call (Levi and the team).
   Messages go through the NeshamaGazine server and both sides check every few seconds.
   Calls go straight between the two computers (PeerJS), so nobody in the middle hears them. */
(function(){
  var CSS = '.tc{display:flex;flex-direction:column;height:min(70vh,560px);background:#fffaf2;border:1.5px solid #12294a;border-radius:12px;overflow:hidden;font:500 15px/1.45 Figtree,"Segoe UI",system-ui,sans-serif;color:#12294a}' +
    '.tc-top{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#12294a;color:#f5e4cc}.tc-top b{flex:1;font-weight:800}' +
    '.tc-call{appearance:none;border:0;border-radius:999px;background:#f5e4cc;color:#12294a;font:800 .85rem inherit;padding:8px 14px;cursor:pointer;display:flex;align-items:center;gap:6px}' +
    '.tc-call.end{background:#c0392b;color:#fff}' +
    '.tc-list{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:6px;background:#f5e4cc}' +
    '.tc-b{max-width:78%;padding:8px 12px;border-radius:16px;white-space:pre-wrap;word-wrap:break-word}' +
    '.tc-b.me{align-self:flex-end;background:#12294a;color:#f5e4cc;border-bottom-right-radius:4px}' +
    '.tc-b.them{align-self:flex-start;background:#fff;border:1px solid rgba(18,41,74,.15);border-bottom-left-radius:4px}' +
    '.tc-b small{display:block;opacity:.6;font-size:.7rem;margin-top:2px;text-align:right}' +
    '.tc-b.sys{align-self:center;background:none;opacity:.65;font-size:.8rem;font-weight:700}' +
    '.tc-in{display:flex;gap:8px;padding:10px;border-top:1px solid rgba(18,41,74,.15);background:#fffaf2}' +
    '.tc-in input{flex:1;min-width:0;padding:11px 14px;border:1.5px solid rgba(18,41,74,.3);border-radius:999px;font:500 1rem inherit;background:#fff;color:#12294a}' +
    '.tc-in button{appearance:none;border:0;border-radius:999px;background:#12294a;color:#f5e4cc;font:800 .95rem inherit;padding:0 18px;cursor:pointer}' +
    '.tc-ring{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#12294a;color:#f5e4cc;font-weight:800;animation:tcRing 1s ease-in-out infinite alternate}' +
    '.tc-ring span{flex:1}.tc-ring button{appearance:none;border:0;border-radius:999px;padding:8px 14px;font:800 .85rem inherit;cursor:pointer}' +
    '.tc-ring .yes{background:#2e9d5b;color:#fff}.tc-ring .no{background:#f5e4cc;color:#12294a}' +
    '@keyframes tcRing{to{background:#1f3e6b}}.tc-st{font-size:.8rem;opacity:.75}';
  function esc(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function tm(t){ try { return new Date(t).toLocaleTimeString([], { hour:'numeric', minute:'2-digit' }); } catch(e){ return ''; } }
  var peerLib = null;
  function needPeer(){ if (window.Peer) return Promise.resolve(); if (peerLib) return peerLib;
    peerLib = new Promise(function(ok, no){ var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); return peerLib; }
  function ring(){ try { var a = new (window.AudioContext || window.webkitAudioContext)(); [0, .35].forEach(function(d){ var o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.18, a.currentTime + d); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d + .3); o.start(a.currentTime + d); o.stop(a.currentTime + d + .3); }); } catch(e){} }

  window.NGTeamChat = { mount: function(el, o){
    if (!document.getElementById('tc-css')){ var st = document.createElement('style'); st.id = 'tc-css'; st.textContent = CSS; document.head.appendChild(st); }
    el.innerHTML = '<div class="tc"><div class="tc-top"><b>' + esc(o.otherName) + '</b><span class="tc-st"></span><button type="button" class="tc-call">Call</button></div><div class="tc-ring" hidden><span></span><button type="button" class="yes">Answer</button><button type="button" class="no">Decline</button></div><div class="tc-list"></div><form class="tc-in"><input placeholder="Write a message" maxlength="2000"><button type="submit">Send</button></form></div>';
    var list = el.querySelector('.tc-list'), inp = el.querySelector('.tc-in input'), callBtn = el.querySelector('.tc-call'), ringBar = el.querySelector('.tc-ring'), stat = el.querySelector('.tc-st');
    var msgs = [], seen = 0, timer = null, alive = true, handled = {}, peer = null, call = null, mic = null, audio = new Audio(), first = true;
    try { handled = JSON.parse(sessionStorage.getItem('tc_h') || '{}'); } catch(e){}
    audio.autoplay = true;
    function draw(){ var atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      list.innerHTML = msgs.length ? msgs.map(function(m, i){ var me = m.who === o.me, last = i === msgs.length - 1;
        if (m.html) return '<div class="tc-b ' + (me ? 'me' : 'them') + ' tc-x">' + m.html + '<small>' + tm(m.at) + '</small></div>';
        if (m.call) return '<div class="tc-b sys">' + (me ? 'You called' : esc(o.otherName) + ' called') + ' · ' + tm(m.at) + '</div>';
        return '<div class="tc-b ' + (me ? 'me' : 'them') + '">' + esc(m.t) + '<small>' + tm(m.at) + (me && last && seen >= m.at ? ' · Seen' : '') + '</small></div>'; }).join('')
        : '<div class="tc-b sys">Say hi!</div>';
      if (atEnd || first){ list.scrollTop = list.scrollHeight; first = false; } }
    function poll(){ if (!alive) return; o.load().then(function(j){ msgs = j.msgs || []; seen = j.seen || 0; draw(); checkRing(); }).catch(function(e){ list.innerHTML = '<div class="tc-b sys">' + esc(e && e.message || 'Could not load the chat.') + '</div>'; }); }
    function loop(){ clearTimeout(timer); if (!alive) return; if (!document.hidden) poll(); timer = setTimeout(loop, 4000); }
    el.querySelector('.tc-in').addEventListener('submit', function(e){ e.preventDefault(); var t = inp.value.trim(); if (!t) return; inp.value = '';
      msgs.push({ who: o.me, t: t, at: Date.now() }); draw(); list.scrollTop = list.scrollHeight; o.send(t).then(poll).catch(function(){ inp.value = t; }); });
    /* calls */
    function hang(note){ if (call) try { call.close(); } catch(e){} if (peer) try { peer.destroy(); } catch(e){} if (mic) mic.getTracks().forEach(function(t){ t.stop(); });
      call = peer = mic = null; audio.srcObject = null; callBtn.textContent = 'Call'; callBtn.classList.remove('end'); stat.textContent = note || ''; }
    function getMic(){ return navigator.mediaDevices.getUserMedia({ audio: true }).then(function(s){ mic = s; return s; }); }
    function connected(c){ call = c; c.on('stream', function(s){ audio.srcObject = s; stat.textContent = 'On a call'; });
      c.on('close', function(){ hang('Call ended'); }); c.on('error', function(){ hang('Call ended'); }); }
    callBtn.addEventListener('click', function(){ if (peer){ hang('Call ended'); return; }
      var id = 'ngcall-' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
      stat.textContent = 'Getting the microphone…';
      Promise.all([needPeer(), getMic()]).then(function(){ peer = new Peer(id); callBtn.textContent = 'Hang up'; callBtn.classList.add('end');
        peer.on('open', function(){ stat.textContent = 'Ringing…'; handled[id] = 1; o.send('Calling…', id).then(poll); });
        peer.on('call', function(c){ c.answer(mic); connected(c); });
        peer.on('error', function(){ hang('The call did not connect'); });
        setTimeout(function(){ if (peer && !call) hang('No answer'); }, 60000); })
        .catch(function(){ hang('Allow the microphone to call'); }); });
    function checkRing(){ if (peer) return; var m = msgs.slice().reverse().filter(function(x){ return x.call; })[0];
      if (!m || m.who === o.me || handled[m.call] || Date.now() - m.at > 60000){ ringBar.hidden = true; return; }
      if (ringBar.hidden){ ringBar.hidden = false; ringBar.querySelector('span').textContent = o.otherName + ' is calling'; ring(); } else ring();
      ringBar.querySelector('.yes').onclick = function(){ handled[m.call] = 1; save(); ringBar.hidden = true; stat.textContent = 'Connecting…';
        Promise.all([needPeer(), getMic()]).then(function(){ peer = new Peer(); callBtn.textContent = 'Hang up'; callBtn.classList.add('end');
          peer.on('open', function(){ connected(peer.call(m.call, mic)); }); peer.on('error', function(){ hang('The call did not connect'); }); })
          .catch(function(){ hang('Allow the microphone to answer'); }); };
      ringBar.querySelector('.no').onclick = function(){ handled[m.call] = 1; save(); ringBar.hidden = true; }; }
    function save(){ try { sessionStorage.setItem('tc_h', JSON.stringify(handled)); } catch(e){} }
    document.addEventListener('visibilitychange', function(){ if (!document.hidden) poll(); });
    loop();
    return { stop: function(){ alive = false; clearTimeout(timer); hang(); }, refresh: poll };
  } };
})();
