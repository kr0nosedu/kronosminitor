// KRONOS MONITOR - servidor local, sem dependencias
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const PORT = 8090, pinFile = path.join(__dirname, 'pin.txt');
if (!fs.existsSync(pinFile)) fs.writeFileSync(pinFile, String(crypto.randomInt(100000, 1000000)));
const PIN = fs.readFileSync(pinFile, 'utf8').trim();
const peers = {}, fails = {};
let screens = [], control = false, monitor = 0, helper = null;
if (process.platform === 'win32') {
  helper = require('child_process').spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'input.ps1')], { stdio: ['pipe', 'pipe', 'inherit'] });
  require('readline').createInterface({ input: helper.stdout }).on('line', l => { try { screens = JSON.parse(l); monitor = Math.max(0, screens.findIndex(s => s.primary)); } catch {} });
  helper.on('exit', () => helper = null);
}
const unit = n => Math.min(1, Math.max(0, +n || 0)).toFixed(4);
function input(m) {
  if (!control) return;
  const send_ = l => { if (helper) helper.stdin.write(l + '\n'); else if (process.env.KM_DEBUG) console.log('input', l); };
  const KEYS = ['enter','backspace','tab','esc','up','down','left','right','win','alttab','copy','paste','undo','showdesktop','taskview','volup','voldown','mute','play'];
  if (m.t === 'key') { if (KEYS.includes(m.k)) send_('key 0 ' + m.k); return; }
  if (m.t === 'text') { if (typeof m.s === 'string' && m.s) send_('text 0 ' + Buffer.from(m.s.slice(0, 300), 'utf8').toString('base64')); return; }
  if (!['move', 'down', 'up', 'rdown', 'rup', 'wheel'].includes(m.t)) return;
  const line = m.t === 'wheel' ? `wheel ${monitor} ${Math.max(-600, Math.min(600, m.d | 0))}` : `${m.t} ${monitor} ${unit(m.x)} ${unit(m.y)}`;
  if (helper) helper.stdin.write(line + '\n'); else if (process.env.KM_DEBUG) console.log('input', line);
}
const ips = () => Object.values(os.networkInterfaces()).flat().filter(i => i.family === 'IPv4' && !i.internal).map(i => i.address);
const send = (role, msg) => peers[role] && peers[role].write('data: ' + JSON.stringify(msg) + '\n\n');

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), ip = req.socket.remoteAddress;
  const local = /^(::1|127\.|::ffff:127\.)/.test(ip) && /^(localhost|127\.0\.0\.1):/.test(req.headers.host || '');
  const end = (code, body = '', type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
  const role = u.searchParams.get('role');
  const allowed = () => {
    if (role === 'pc') return local;
    if (role !== 'tab' || (fails[ip] || 0) >= 10) return false;
    if (u.searchParams.get('pin') === PIN) return true;
    fails[ip] = (fails[ip] || 0) + 1; return false;
  };
  if (u.pathname === '/') return end(200, fs.readFileSync(path.join(__dirname, 'tablet.html')), 'text/html');
  if (u.pathname === '/pc') return local ? end(200, fs.readFileSync(path.join(__dirname, 'pc.html')), 'text/html') : end(403);
  if (u.pathname === '/info') return local ? end(200, JSON.stringify({ pin: PIN, urls: ips().map(a => `http://${a}:${PORT}`) }), 'application/json') : end(403);
  if (u.pathname === '/control') {
    if (!local) return end(403);
    if (req.method === 'POST') {
      if (req.headers.origin !== 'http://' + req.headers.host) return end(403);
      if (u.searchParams.has('on')) control = u.searchParams.get('on') === '1';
      const m = +u.searchParams.get('monitor');
      if (u.searchParams.has('monitor') && screens[m]) monitor = m;
    }
    return end(200, JSON.stringify({ control, monitor, screens }), 'application/json');
  }
  if (u.pathname === '/input' && req.method === 'POST') {
    const origin = req.headers.origin;
    if ((origin && origin !== 'http://' + req.headers.host) || role !== 'tab' || !allowed()) return end(403);
    let b = '';
    req.on('data', d => { b += d; if (b.length > 2000) req.destroy(); });
    req.on('end', () => { try { JSON.parse(b).forEach(input); end(204); } catch { end(400); } });
    return;
  }
  if (u.pathname === '/events') {
    if (!allowed()) return end(403);
    if (peers[role]) peers[role].end();
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write(': ok\n\n'); peers[role] = res;
    req.on('close', () => { if (peers[role] === res) delete peers[role]; });
    if (peers.pc && peers.tab) send('pc', { type: 'ready' });
    return;
  }
  if (u.pathname === '/send' && req.method === 'POST') {
    const origin = req.headers.origin;
    if ((origin && origin !== 'http://' + req.headers.host) || !allowed()) return end(403);
    let b = '';
    req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); });
    req.on('end', () => { try { send(role === 'pc' ? 'tab' : 'pc', JSON.parse(b)); end(204); } catch { end(400); } });
    return;
  }
  end(404);
}).listen(PORT, '0.0.0.0', () => console.log(`KRONOS MONITOR\nPC:     http://localhost:${PORT}/pc\nTablet: ${ips().map(a => `http://${a}:${PORT}`).join('  ')}\nPIN:    ${PIN}`));
