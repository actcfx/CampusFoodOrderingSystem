import { createServer } from '../../frontend/node_modules/vite/dist/node/index.js';
const server = await createServer({ root: new URL('../../frontend/', import.meta.url).pathname, server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3100' } } });
await server.listen();
