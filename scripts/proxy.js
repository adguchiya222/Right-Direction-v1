const http = require('http');
const net = require('net');

const listenPort = parseInt(process.argv[2] || process.env.PORT || '3002', 10);
const targetPort = parseInt(process.argv[3] || process.env.TARGET_PORT || '3001', 10);

const server = http.createServer((req, res) => {
  const options = {
    hostname: '127.0.0.1',
    port: targetPort,
    path: req.url,
    method: req.method,
    headers: req.headers,
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    res.writeHead(502);
    res.end('Bad gateway');
  });

  req.pipe(proxyReq, { end: true });
});

server.on('upgrade', (req, socket, head) => {
  const srvSocket = net.connect(targetPort, '127.0.0.1', () => {
    srvSocket.write(head);
    socket.pipe(srvSocket).pipe(socket);
  });
  srvSocket.on('error', () => socket.destroy());
});

server.listen(listenPort, () => {
  console.log(`Proxy listening on http://localhost:${listenPort} -> http://localhost:${targetPort}`);
});
