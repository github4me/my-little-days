// Builds only the two approved public documents. Internal submission notes stay local.
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const out = path.join(root, 'site');
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const inline = (s) => escape(s).replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, href) => {
  const url = href === 'privacy-policy.md' ? 'privacy/' : href;
  if (!/^(https:\/\/|mailto:|privacy\/)/.test(url)) throw new Error(`Unexpected link: ${url}`);
  return `<a href="${url}">${text}</a>`;
}).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function build(filename, title, description, prefix, current, destination) {
  const markdown = fs.readFileSync(path.join(root, filename), 'utf8');
  if (/DRAFT|\*\*\[|\[set when|Before publication/.test(markdown)) throw new Error('Unresolved draft annotation');
  const sections = [];
  const blocks = markdown.trim().split(/\n\s*\n/).flatMap((block) => {
    if (block.startsWith('# ') || block.startsWith('©')) return [];
    if (block.startsWith('## ')) {
      const heading = block.slice(3), id = slug(heading);
      sections.push({heading, id});
      return [`<h2 id="${id}">${inline(heading)}</h2>`];
    }
    if (block.startsWith('- ')) return [`<ul>${block.split('\n').map(line => `<li>${inline(line.slice(2))}</li>`).join('')}</ul>`];
    return [`<p>${inline(block.replaceAll('\n', ' '))}</p>`];
  });
  const toc = `<details class="contents"><summary>On this page</summary><ul>${sections.map(s => `<li><a href="#${s.id}">${escape(s.heading)}</a></li>`).join('')}</ul></details>`;
  // Keep the introduction visible before the optional section index.
  const firstHeading = blocks.findIndex(block => block.startsWith('<h2'));
  blocks.splice(firstHeading < 0 ? 1 : firstHeading, 0, toc);
  const html = `<!doctype html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="referrer" content="strict-origin-when-cross-origin"><title>${escape(title)} | My Little Days</title><meta name="description" content="${escape(description)}"><link rel="stylesheet" href="${prefix}styles.css"></head>
<body><a class="skip" href="#main">Skip to content</a><header class="masthead"><a class="brand" href="${prefix || './'}">My Little Days</a><nav aria-label="Main"><a href="${prefix || './'}"${current === 'support' ? ' aria-current="page"' : ''}>Support</a><a href="${prefix}privacy/"${current === 'privacy' ? ' aria-current="page"' : ''}>Privacy</a></nav></header>
<main id="main"><h1 class="page-title">${escape(title)}</h1><article class="document" aria-label="${escape(title)}">${blocks.join('\n')}</article></main>
<footer><p>© 2018 Reticle Information Technology Pty Ltd.</p><p><a href="mailto:contact@reticle.com.au">contact@reticle.com.au</a></p></footer></body></html>\n`;
  const dest = path.join(out, destination);
  fs.mkdirSync(path.dirname(dest), {recursive: true});
  fs.writeFileSync(dest, html);
}
build('support.md', 'Support', 'Help with My Little Days: personal records, family sharing, backups, reminders, Apple Watch and account deletion.', '', 'support', 'index.html');
build('privacy-policy.md', 'Privacy policy', 'How My Little Days handles personal records, optional family sharing, support, purchases, retention and deletion.', '../', 'privacy', 'privacy/index.html');
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Built support and privacy pages without scripts or remote assets.');
