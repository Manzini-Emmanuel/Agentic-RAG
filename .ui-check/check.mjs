import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(here, '..', 'frontend');
const shots = path.join(here, 'shots');
mkdirSync(shots, { recursive: true });
const axeSource = readFileSync(path.join(here, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');

const BASE = 'http://localhost:4173';
const SME = { id: '00000000-0000-0000-0000-000000000000', name: 'Chiedza Fresh Produce' };
const USER = {
  id: 1, username: 'emmar', email: 'e@example.com', role: 'admin',
  is_staff: true, is_superuser: true, is_active: true, sme: SME,
};

const days = Array.from({ length: 7 }, (_, i) => `Day ${i + 1}`);
const MOCK = {
  'auth/me/': USER,
  'chat/sessions/': [
    { id: 11, title: 'Top 5 products by revenue this month', sme: SME.id },
    { id: 12, title: 'Summarise our returns policy', sme: SME.id },
  ],
  'chat/sessions/11/': {
    id: 11,
    messages: [
      { id: 1, role: 'user', content: 'What are the top 3 products by revenue?' },
      {
        id: 2, role: 'assistant',
        content: '## Top products\n\nHere are the **top three** by revenue:\n\n| Product | Revenue |\n|---|---|\n| Tomatoes | $127.50 |\n| Potatoes (10kg) | $99.00 |\n| Onions | $64.00 |\n\n```sql\nSELECT name, SUM(total_amount) FROM sales GROUP BY name;\n```\n\n> Figures come from the sales table.',
        metadata: {
          intent: 'sql', confidence: 0.95, latency_ms: 4210,
          sources: ['chiedza_sme_data.xlsx'],
          sql_generated: 'SELECT p.name, SUM(s.total_amount) FROM sales s JOIN products p ON p.id = s.product_id GROUP BY p.name ORDER BY 2 DESC LIMIT 3',
          follow_up: 'Would you like to analyze this further?',
        },
      },
    ],
  },
  'core/smes/': [
    { id: SME.id, name: SME.name, created_at: '2026-07-11T10:00:00Z', document_count: 4, member_count: 3, has_sql_data: true },
    { id: '2', name: 'Alpha Traders', created_at: '2026-10-01T10:00:00Z', document_count: 0, member_count: 0, has_sql_data: false },
  ],
  'core/metrics/': {
    total_queries: 128, queries_trend: '+12%', avg_response_time_ms: 5200, response_trend_ms: -300,
    total_documents: 4, total_smes: 2,
    intent_breakdown: { sql: 60, rag: 50, hybrid: 8, clarify: 10 },
    daily_query_volume: Array.from({ length: 14 }, (_, i) => ({ day: `D${i + 1}`, queries: 5 + ((i * 7) % 13) })),
    daily_latency: days.map((d, i) => ({ day: d, ms: 4000 + i * 150 })),
    daily_accuracy: days.map((d, i) => ({ name: d, accuracy: 80 + i, target: 85 })),
    latest_eval: {
      model_name: 'gpt-4o-mini', created_at: '2026-10-30', test_cases_count: 8,
      faithfulness: 91, context_relevance: 84, answer_relevance: 88, overall_score: 88,
      results: [
        { id: 'TC-01', category: 'RAG', query: 'Who is the registered owner of Chiedza Fresh Produce?', intent_match: true, detected_intent: 'rag', faithfulness: 95, context_relevance: 90, latency_ms: 3800 },
        { id: 'TC-04', category: 'SQL', query: 'Top 5 products by revenue', intent_match: false, detected_intent: 'hybrid', faithfulness: 80, context_relevance: 70, latency_ms: 6100 },
      ],
    },
  },
  'core/audit-logs/': [
    { id: 'a', action: 'Agent Query (SQL)', user: SME.name, resource: 'Top 5 products by revenue', timestamp: '2026-10-31 09:12:00', status: 'Success', latency_ms: 4210, intent: 'sql' },
    { id: 'b', action: 'Document Upload', user: SME.name, resource: 'Organisational Projects Guidelines.pdf', timestamp: '2026-10-31 08:40:00', status: 'Success', latency_ms: null, intent: null },
    { id: 'c', action: 'Agent Query (Clarify)', user: SME.name, resource: 'hi', timestamp: '2026-10-30 18:00:00', status: 'Warning', latency_ms: 900, intent: 'clarify' },
  ],
  'documents/all/': [
    { id: 'd1', sme: SME.id, filename: 'Organisational Projects Guidelines.pdf', doc_type: 'policy', vector_ids: ['x'], uploaded_at: '2026-07-11T20:41:03Z' },
    { id: 'd2', sme: SME.id, filename: 'chiedza_sme_data.xlsx', doc_type: 'report', vector_ids: [], uploaded_at: '2026-07-12T09:00:00Z' },
  ],
  'auth/admin/users/': [
    { id: 1, username: 'emmar', email: 'e@example.com', role: 'admin', is_staff: true, is_superuser: true, is_active: true, date_joined: '2026-07-01T10:00:00Z', last_login: '2026-10-31T08:00:00Z', sme: SME },
    { id: 7, username: 'tendai', email: 'tendai@example.com', role: 'staff', is_staff: false, is_superuser: false, is_active: false, date_joined: '2026-10-29T10:00:00Z', last_login: null, sme: null },
  ],
};

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

async function installMocks(context) {
  await context.route('http://localhost:8000/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    const key = new URL(req.url()).pathname.replace(/^\/api\//, '');
    if (req.method() === 'GET' && key in MOCK) {
      return route.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify(MOCK[key]) });
    }
    return route.fulfill({ status: 404, headers: CORS, contentType: 'application/json', body: '{"detail":"not mocked"}' });
  });
}

const VIEWPORTS = [320, 768, 1024, 1440];
const PAGES = [
  { name: 'login', url: '/login', auth: false },
  { name: 'register', url: '/register', auth: false },
  { name: 'chat-empty', url: '/', auth: true },
  { name: 'admin-metrics', url: '/admin/metrics', auth: true },
  { name: 'admin-documents', url: '/admin/documents', auth: true },
  { name: 'admin-upload', url: '/admin/upload', auth: true },
  { name: 'admin-businesses', url: '/admin/businesses', auth: true },
  { name: 'admin-users', url: '/admin/users', auth: true },
  { name: 'admin-audit', url: '/admin/audit-log', auth: true },
];

async function waitFor(url, ms = 30000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('preview server did not start');
}

async function runAxe(page) {
  await page.evaluate(axeSource);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => ({
      id: v.id, impact: v.impact, help: v.help, count: v.nodes.length,
      sample: v.nodes.slice(0, 2).map((n) => n.target.join(' ')),
      detail: v.id === 'color-contrast'
        ? v.nodes.slice(0, 12).map((n) => {
            const d = (n.any[0] && n.any[0].data) || {};
            return `${n.target.join(' ')} fg=${d.fgColor} bg=${d.bgColor} ratio=${d.contrastRatio} text="${(n.html || '').replace(/<[^>]+>/g, '').slice(0, 30)}"`;
          })
        : undefined,
    }));
  });
}

const results = [];
const consoleErrors = [];
const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { cwd: frontend, shell: true, stdio: 'ignore' });

try {
  await waitFor(BASE);
  const browser = await chromium.launch({ channel: 'msedge' });

  for (const width of VIEWPORTS) {
    for (const auth of [false, true]) {
      const context = await browser.newContext({ viewport: { width, height: 800 } });
      await installMocks(context);
      if (auth) await context.addInitScript(() => localStorage.setItem('access_token', 'test'));
      const page = await context.newPage();
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[${width}] ${m.text().slice(0, 160)}`); });
      page.on('pageerror', (e) => consoleErrors.push(`[${width}] pageerror ${e.message.slice(0, 160)}`));

      for (const p of PAGES.filter((x) => x.auth === auth)) {
        await page.goto(BASE + p.url, { waitUntil: 'networkidle' });
        await page.waitForTimeout(600);
        const overflow = await page.evaluate(() => ({
          page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          wide: [...document.querySelectorAll('body *')]
            .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > window.innerWidth + 1 && !el.closest('.overflow-x-auto, .overflow-hidden, .overflow-y-auto, [class*="overflow"]'); })
            .slice(0, 3).map((el) => el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 40)),
        }));
        const axe = await runAxe(page);
        await page.screenshot({ path: path.join(shots, `${p.name}-${width}.png`) });
        results.push({ page: p.name, width, overflowPx: overflow.page, escaping: overflow.wide, axe });
      }

      if (auth) {
        // Chat with a conversation open
        await page.goto(BASE + '/', { waitUntil: 'networkidle' });
        const drawerToggle = page.getByRole('button', { name: /chat history/i });
        if (width < 768) await drawerToggle.click();
        await page.getByRole('button', { name: /Top 5 products/ }).click();
        await page.waitForTimeout(700);
        if (width < 768) {
          const stillOpen = await page.evaluate(() => {
            const el = document.getElementById('chat-sidebar');
            return el ? el.getBoundingClientRect().right > 0 : null;
          });
          results.push({ page: 'chat-drawer-closes-after-select', width, drawerStillVisible: stillOpen });
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        const axe = await runAxe(page);
        await page.screenshot({ path: path.join(shots, `chat-conversation-${width}.png`) });
        results.push({ page: 'chat-conversation', width, overflowPx: overflow, axe });

        if (width < 768) {
          await drawerToggle.click();
          await page.waitForTimeout(500);
          await page.screenshot({ path: path.join(shots, `chat-drawer-open-${width}.png`) });
          const axeOpen = await runAxe(page);
          results.push({ page: 'chat-drawer-open', width, axe: axeOpen });
        }
      }
      await context.close();
    }
  }
  await browser.close();
} finally {
  server.kill();
  spawn('taskkill', ['/pid', String(server.pid), '/T', '/F'], { shell: true, stdio: 'ignore' });
}

writeFileSync(path.join(here, 'results.json'), JSON.stringify({ results, consoleErrors }, null, 2));
console.log('done:', results.length, 'checks');
