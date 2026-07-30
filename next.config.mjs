import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

function getLatestSourceDate() {
  let gitTimestamp = 0;
  let gitDateStr = '';

  try {
    const gitUnix = execSync('git log -1 --format=%ct', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (gitUnix) {
      gitTimestamp = parseInt(gitUnix, 10) * 1000;
      const date = new Date(gitTimestamp);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      gitDateStr = `${day}/${month}/${year}`;
    }
  } catch (e) {
    // Git fallback
  }

  let newestMtime = gitTimestamp;

  function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
          scanDir(fullPath);
        } else if (stat.mtimeMs > newestMtime) {
          newestMtime = stat.mtimeMs;
        }
      } catch (err) {
        // Ignore unreadable files
      }
    }
  }

  try {
    scanDir(path.join(process.cwd(), 'src'));
  } catch (e) {}

  if (newestMtime > 0) {
    const date = new Date(newestMtime);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  return gitDateStr || new Date().toLocaleDateString('pt-BR');
}

const appVersion = getLatestSourceDate();

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
};

export default nextConfig;
