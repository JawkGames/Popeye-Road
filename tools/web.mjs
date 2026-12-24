import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const item of ['index.html', 'style.css', 'src', 'assets', 'vendor']) {
  cpSync(item, 'dist/' + item, { recursive: true });
}
