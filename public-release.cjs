'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Only media under the two designated public trees may be added without a manifest change.
const media = /^(?:assets|eunwol)\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpe?g|webp|svg|ico|mp4|webm|woff2?)$/i;
const documentedType = /\.(?:html|js|css|png|jpe?g|webp|svg|ico|mp4|webm|woff2?|xml|txt|json)$/i;
const privateName = /(?:^|\/)(?:\.|src\/|docs\/|firebase\/|config\/|node_modules\/)|(?:^|[\/._-])(?:credentials?|service[-_]?account|secrets?|backup|private[-_]?key|env)(?:[\/._-]|$)/i;

function selectFiles(files, manifest) {
  const tracked = new Set(files);
  const approved = new Set(manifest.split(/\r?\n/).filter(Boolean));
  for (const name of approved) {
    if (!tracked.has(name) || !documentedType.test(name) || privateName.test(name) ||
        !/^[\w-][\w.-]*(?:\/[\w-][\w.-]*)*$/.test(name) || name === 'index.html') {
      throw new Error('Review invalid or missing public file in config/public-files.list');
    }
  }
  return files.filter(name => approved.has(name) || (media.test(name) && !privateName.test(name)));
}

// Check each ancestor too. A directory link could otherwise make an ordinary file point outside the site.
function checkSources(root, files, stat = fs.lstatSync) {
  const dirs = new Set();
  for (const name of files) {
    const parts = name.split('/');
    if (parts.some(p => !p || p === '.' || p === '..' || /[\\:\0]/.test(p))) throw new Error('Invalid source path');
    let dir = root;
    for (const part of parts.slice(0, -1)) {
      dir = path.join(dir, part);
      if (!dirs.has(dir)) {
        if (!stat(dir).isDirectory()) throw new Error('Expected ordinary source directory');
        dirs.add(dir);
      }
    }
    if (!stat(path.join(dir, parts.at(-1))).isFile()) throw new Error('Expected ordinary source file');
  }
}

// Check rendered pages as well as copied text. Never include matching text in a build log.
function checkPublicText(text) {
  if (/-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|["']type["']\s*:\s*["']service_account["']|["']private_key["']\s*:|(?:^|[\s"'])(?:OPENAI_API_KEY|ANTHROPIC_API_KEY|FIREBASE_PRIVATE_KEY|PAYAPP_LINKKEY|PAYAPP_LINKVAL|KAKAO_CLIENT_SECRET)["']?\s*[:=]\s*["']?[^\s"']/im.test(text)) {
    throw new Error('Possible credential in public output. Publication stopped.');
  }
}
module.exports = { selectFiles, checkSources, checkPublicText };
