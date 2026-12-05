// 가이드 목록·관련 글·사이트맵 동기화 스크립트
// 사용: node tools/sync-guides.mjs
// tools/guides.json 을 기준으로 다음을 다시 씁니다.
//  - guide/index.html 의 <ul class="glist"> (고정 글 먼저, 그다음 새 글 최신순)
//  - index.html 의 <ul class="gl"> : 많이 찾는 글(top 순서) 6편, '가이드 전체 보기 (N편)' 숫자
//  - 각 가이드 글 아래 '함께 보면 좋은 글' 3편 (rel 값, 없으면 목록에서 가까운 글)
//  - 모든 페이지 푸터: 긴 가이드 목록을 없애고 '가이드 전체' 링크 한 줄로
//  - sitemap.xml 전체
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://chakeun.gudwnslaaa.workers.dev';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const guides = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/guides.json'), 'utf8'));
const slugs = new Set();
for (const g of guides) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(g.slug)) throw new Error('slug 형식 오류: ' + g.slug);
  if (slugs.has(g.slug)) throw new Error('slug 중복: ' + g.slug);
  slugs.add(g.slug);
  if (!fs.existsSync(path.join(ROOT, 'guide', g.slug, 'index.html'))) throw new Error('글 파일 없음: guide/' + g.slug + '/index.html');
  if (!g.title || !g.sub || !/^\d{4}-\d{2}-\d{2}$/.test(g.date)) throw new Error('항목 정보 부족: ' + g.slug);
}
const pinned = guides.filter(g => g.pin);
const fresh = guides.filter(g => !g.pin).map((g, i) => ({ g, i }))
  .sort((a, b) => b.g.date.localeCompare(a.g.date) || b.i - a.i).map(x => x.g);

const glist = [...pinned, ...fresh].map(g =>
  `<li><a href="/guide/${g.slug}/"><b>${esc(g.title)}</b><span>${esc(g.sub)}</span></a></li>`).join('\n');
const bySlug = Object.fromEntries(guides.map(g => [g.slug, g]));
const topList = guides.filter(g => g.top).sort((a, b) => a.top - b.top);
const popular = (topList.length >= 6 ? topList : [...topList, ...guides.filter(g => !g.top)]).slice(0, 6).map(g =>
  `<li><a href="/guide/${g.slug}/">${esc(g.title)}</a></li>`).join('\n');
function relatedOf(g) {
  let r = (g.rel || []).filter(s => s !== g.slug && bySlug[s]);
  if (r.length < 3) {
    const i = guides.indexOf(g);
    for (let k = 1; r.length < 3 && k < guides.length; k++) {
      const c = guides[(i + k) % guides.length].slug;
      if (c !== g.slug && !r.includes(c)) r.push(c);
    }
  }
  return r.slice(0, 3).map(s => bySlug[s]);
}
const relBlock = g => `<!--rel--><nav class="related" aria-label="함께 보면 좋은 글"><h2>함께 보면 좋은 글</h2><ul>` +
  relatedOf(g).map(r => `<li><a href="/guide/${r.slug}/"><b>${esc(r.title)}</b><span>${esc(r.sub)}</span></a></li>`).join('') +
  `</ul><a class="allg2" href="/guide/">가이드 전체 보기 (${guides.length}편)</a></nav><!--/rel-->`;

function htmlFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', '.wrangler', 'tools', 'docs', 'src', 'img'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...htmlFiles(p));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

let changed = 0;
for (const f of htmlFiles(ROOT)) {
  const before = fs.readFileSync(f, 'utf8');
  let h = before;
  // 푸터: 긴 목록 제거, '가이드 전체' 링크 보장
  h = h.replace(/<h2>장례 후 할 일 가이드<\/h2>\s*<ul>[\s\S]*?<\/ul>\s*/, '');
  if (h.includes('class="sitefoot"') && !h.includes('<a href="/guide/">가이드 전체</a>'))
    h = h.replace('<p><a href="/about">사이트 소개</a>', '<p><a href="/guide/">가이드 전체</a> · <a href="/about">사이트 소개</a>');
  // 메인: 많이 찾는 글 6편 + 전체 수
  h = h.replace(/(<ul class="gl">)[\s\S]*?(<\/ul>)/, `$1\n${popular}\n$2`);
  h = h.replace(/(<a class="allg" href="\/guide\/">)[^<]*(<\/a>)/, `$1가이드 전체 보기 (${guides.length}편)$2`);
  // 가이드 글: 관련 글
  const m = path.relative(ROOT, f).match(/^guide\/([^/]+)\/index\.html$/);
  if (m && bySlug[m[1]]) {
    h = h.replace(/\n*<!--rel-->[\s\S]*?<!--\/rel-->/, '');
    h = h.replace('</article>', '</article>\n' + relBlock(bySlug[m[1]]));
  }
  h = h.replace(/(<ul class="glist">)[\s\S]*?(<\/ul>)/, `$1\n${glist}\n$2`);
  if (h !== before) { fs.writeFileSync(f, h); changed++; }
}

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const newest = guides.reduce((m, g) => ((g.mod || g.date) > m ? (g.mod || g.date) : m), '2026-12-03');
const urls = [
  [`${SITE}/`, newest, '1.0'],
  [`${SITE}/guide/`, newest, '0.8'],
  ...[...pinned, ...fresh].map(g => [`${SITE}/guide/${g.slug}/`, g.mod || g.date, '0.8']),
  [`${SITE}/about`, '2026-12-03', '0.3'],
  [`${SITE}/privacy`, '2026-12-03', '0.3'],
];
const sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(([u, d, p]) => `  <url><loc>${u}</loc><lastmod>${d}</lastmod><priority>${p}</priority></url>`).join('\n') +
  `\n</urlset>\n`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sm);
console.log(`가이드 ${guides.length}편 (고정 ${pinned.length}, 새 글 ${fresh.length}) · HTML ${changed}개 갱신 · sitemap ${urls.length}개 주소 · 오늘 ${today}`);
