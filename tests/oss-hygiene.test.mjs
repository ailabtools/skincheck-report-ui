import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';

const read = file => readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const skip = new Set(['.git', '.next', 'node_modules', 'coverage', 'out']);

function* files(dir = '.') {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    // Never open a developer's environment files.
    if (skip.has(entry.name) || entry.name.startsWith('.env')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else if (entry.isFile()) yield relative('.', path).replaceAll('\\', '/');
  }
}

const paths = [...files()];
const texts = paths.filter(
  path =>
    /\.(?:[cm]?[jt]sx?|html|css|json|md|ya?ml|txt)$/i.test(path) &&
    path !== 'tests/oss-hygiene.test.mjs'
);
const integrations =
  /\b(?:pvuv|ailabtools|i18next|mediapipe|stripe|checkout|billing|ali-oss|aliyuncs|plan-modal|pro-locked-overlay|workflow-header|zh-cn|zh-tw)\b|\/api\/(?:login|auth|payment)\b/i;
const sensitive =
  /(?:skincheck[-_]api[-_]key|api[-_]?key|password|access[-_]?token|secret)["']?\s*[:=]\s*["'`][^"'`\s]+|\bBearer\s+[\w.-]+|BEGIN [A-Z ]*PRIVATE KEY|\b(?:ghp_|github_pat_|sk_live_)[\w-]{12,}/i;
const internal =
  /(?:^|[^\w])(?:localhost|(?:(?:127|10)\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d+\.\d+|\[::1\])\b|\.(?:internal|lan|localdomain)\b|\/(?:home\/ubuntu|data\/(?:orca|project))\//im;

test('runtime is a standalone Next.js app with English report copy only', () => {
  const pkg = json('package.json');
  const repo = 'https://github.com/ailabtools/skincheck-report-ui';
  const { repository, bugs, ...otherFields } = pkg;
  assert.deepEqual(repository, { type: 'git', url: repo });
  assert.deepEqual(bugs, { url: repo + '/issues' });
  assert.equal(pkg.homepage, 'https://www.skincheck.pro/developer-api-docs/homepage-sample-report');
  assert.equal(pkg.license, 'MIT');
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['next', 'react', 'react-dom']);
  assert.deepEqual(Object.keys(json('src/config/dermaPro.json')).sort(), [
    'carePlanContent',
    'skinAnalysis',
  ]);
  for (const path of texts.filter(
    path => path.startsWith('src/') || path.endsWith('.config.js') || path === 'package.json'
  )) {
    // Only the two exact metadata fields checked above may reference GitHub.
    const text = path === 'package.json' ? JSON.stringify(otherFields) : read(path);
    assert.ok(!integrations.test(path + '\n' + text), 'Main site integration in ' + path);
    assert.ok(!/\p{Script=Han}/u.test(text), 'Non-English source in ' + path);
    for (const [, host] of text.matchAll(/https?:\/\/([^/\s"'`]+)/gi)) {
      const allowed = ['www.skincheck.pro', 'pubmed.ncbi.nlm.nih.gov'];
      if (path === 'src/pages/api/analyze.js') allowed.push('${host}');
      assert.ok(allowed.includes(host), 'Unexpected network origin in ' + path);
    }
  }
});

test('no private hosts, secret literals, or browser-side API credentials', () => {
  assert.match(read('.gitignore'), /^\.env\*$/m);
  for (const path of texts) {
    const text = read(path);
    const code =
      path === 'tests/skincheck-client.test.mjs'
        ? text.replaceAll("apiKey: 'test-only'", '')
        : text;
    assert.ok(!sensitive.test(code), 'Possible credential in ' + path);
    assert.ok(
      !/NEXT_PUBLIC_\w*(?:KEY|TOKEN|SECRET)/i.test(code),
      'Exposed configuration in ' + path
    );
    // The local CLI and its quickstart bind to loopback by design.
    const checked =
      path === 'package.json'
        ? code.replaceAll('next dev -H 127.0.0.1', '').replaceAll('next start -H 127.0.0.1', '')
        : path === 'README.md'
          ? code.replaceAll('http://127.0.0.1:3000', '')
          : code;
    assert.ok(!internal.test(checked), 'Local address or path in ' + path);
    if (
      path.startsWith('src/') &&
      !/^(src\/pages\/api\/|src\/lib\/skincheck-client\.)/.test(path)
    ) {
      assert.ok(
        !/skincheck-api-key|\/api\/developer\/v1|import .*skincheck-client/i.test(text),
        'Direct client access in ' + path
      );
    }
  }
  assert.ok(sensitive.test('apiKey: "example"') && internal.test('http://10.0.0.1'));
});

test('demo has one approved portrait, embedded maps and no personal identifiers or shop links', () => {
  const dir = 'src/config/skin-analyze-sample/';
  assert.deepEqual(
    paths.filter(path => /\.(?:webp|png|jpe?g|gif|avif)$/i.test(path)).sort(),
    ['docs/preview-overview.png', dir + 'front-portrait.jpg']
  );
  for (const path of paths.filter(
    path => path.endsWith('.json') && (path.startsWith(dir) || path.startsWith('tests/fixtures/'))
  )) {
    const text = read(path);
    assert.ok(
      !/"(?:log_id|user_id|task_id|request_id|email|phone|image_url|access_token)"\s*:/i.test(text),
      'Identifying field in ' + path
    );
    assert.ok(!/"purchase_url"\s*:\s*"/i.test(text), 'Active shop link in ' + path);
  }
  assert.equal(json(dir + 'care-report.en.json').language, 'en');
  assert.ok(!/https?:\/\//i.test(read(dir + 'pro-api-response.json')));
});

test('font files are served locally and include redistribution notices', () => {
  const css = read('src/styles/globals.css');
  const resources = [...css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map(match => match[1]);
  assert.ok(resources.length >= 4);
  for (const url of resources) {
    assert.match(url, /^\/fonts\/[\w-]+\.woff2$/);
    assert.ok(paths.includes('public' + url));
  }
  assert.match(read('public/fonts/OFL.txt'), /SIL OPEN FONT LICENSE/);
  assert.match(read('public/fonts/NOTICE.txt'), /Material Symbols/);
  assert.match(read('public/fonts/Apache-2.0.txt'), /Apache License/);
});
