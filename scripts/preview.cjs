const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.mp4': 'video/mp4', '.webm': 'video/webm' };
function createServer() {
  return http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/api/events') { res.writeHead(204).end(); return; }
    let file;
    try { file = path.resolve(root, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : path.extname(pathname) ? pathname : pathname + '.html')); } catch { res.writeHead(400).end(); return; }
    if (!file.startsWith(root + path.sep) || /(?:^|[\\/])\./.test(path.relative(root, file))) { res.writeHead(403).end(); return; }
    fs.stat(file, (err, stat) => {
      if (err || !stat.isFile()) { res.writeHead(404).end(); return; }
      const contentType = types[path.extname(file)] || 'text/plain; charset=utf-8';
      const range = req.headers.range;
      if (range && /^bytes=\d*-\d*$/.test(range)) {
        const [startStr, endStr] = range.replace(/^bytes=/, '').split('-');
        const start = startStr ? Number(startStr) : 0;
        const end = endStr ? Math.min(Number(endStr), stat.size - 1) : stat.size - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }).end();
          return;
        }
        res.writeHead(206, {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Content-Length': end - start + 1
        });
        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Content-Length': stat.size
      });
      fs.createReadStream(file).pipe(res);
    });
  });
}
module.exports = { createServer };
if (require.main === module) createServer().listen(4173, '127.0.0.1', () => console.log('Preview: http://127.0.0.1:4173'));
