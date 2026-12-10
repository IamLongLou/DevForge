import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrokerStore } from './broker.mjs';

const dashboardDirectory = path.dirname(fileURLToPath(import.meta.url));
const dashboardHtml = readFileSync(path.join(dashboardDirectory, 'dashboard.html'));
const dashboardScript = readFileSync(path.join(dashboardDirectory, 'dashboard.js'));

function send(response, status, contentType, body) {
  response.writeHead(status, {
    'Content-Type': contentType,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  });
  response.end(body);
}

export function createDashboardServer(options = {}) {
  const ownsStore = !options.store;
  const store = options.store ?? new BrokerStore();
  const server = createServer((request, response) => {
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      send(response, 405, 'text/plain; charset=utf-8', 'Method not allowed.');
      return;
    }

    let url;
    try {
      url = new URL(request.url, 'http://127.0.0.1');
    } catch {
      send(response, 400, 'text/plain; charset=utf-8', 'Invalid request URL.');
      return;
    }

    try {
      if (url.pathname === '/') {
        send(response, 200, 'text/html; charset=utf-8', dashboardHtml);
      } else if (url.pathname === '/dashboard.js') {
        send(response, 200, 'text/javascript; charset=utf-8', dashboardScript);
      } else if (url.pathname === '/api/orchestrations') {
        send(response, 200, 'application/json; charset=utf-8', JSON.stringify(store.listOrchestrations()));
      } else if (url.pathname === '/api/workers') {
        send(response, 200, 'application/json; charset=utf-8', JSON.stringify(store.listWorkers()));
      } else if (url.pathname === '/api/inbox') {
        send(response, 200, 'application/json; charset=utf-8', JSON.stringify(store.listManagerInbox()));
      } else if (url.pathname.startsWith('/api/orchestrations/')) {
        const orchestrationId = decodeURIComponent(url.pathname.slice('/api/orchestrations/'.length));
        if (!orchestrationId || orchestrationId.includes('/')) {
          send(response, 404, 'text/plain; charset=utf-8', 'Not found.');
          return;
        }
        send(response, 200, 'application/json; charset=utf-8', JSON.stringify(store.getOrchestration(orchestrationId)));
      } else {
        send(response, 404, 'text/plain; charset=utf-8', 'Not found.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Request failed.';
      send(response, 400, 'application/json; charset=utf-8', JSON.stringify({ error: message }));
    }
  });
  if (ownsStore) server.once('close', () => store.close());
  return server;
}

function requestedPort(args) {
  const index = args.indexOf('--port');
  const rawPort = index >= 0 ? args[index + 1] : process.env.DEVFORGE_BROKER_DASHBOARD_PORT ?? '4317';
  if (index >= 0 && rawPort === undefined) throw new Error('--port requires a value.');
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65_535) throw new Error('Port must be an integer from 0 to 65535.');
  return port;
}

function main() {
  const port = requestedPort(process.argv.slice(2));
  const store = new BrokerStore();
  const server = createDashboardServer({ store });
  server.on('close', () => store.close());
  server.on('error', (error) => {
    process.stderr.write(`Dashboard failed: ${error.message}\n`);
    store.close();
    process.exitCode = 1;
  });
  server.listen(port, '127.0.0.1', () => {
    const address = server.address();
    process.stdout.write(`Junie broker dashboard: http://127.0.0.1:${address.port}\n`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : 'Dashboard failed.'}\n`);
    process.exitCode = 1;
  }
}