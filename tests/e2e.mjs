// Optional browser smoke test.
//
//   npm i -D puppeteer-core
//   CHROME=/usr/bin/google-chrome node tests/e2e.mjs --url http://localhost:8080 --lang cpp
//
// It loads the page, optionally pastes a code file, presses the run button and
// prints what the result view actually shows. This is how the deployed copy was
// checked; it is not part of the site and adds no dependency to it.

import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const args = Object.fromEntries(
    process.argv.slice(2).reduce((acc, cur, i, arr) => {
        if (cur.startsWith('--')) acc.push([cur.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
        return acc;
    }, [])
);

const url = args.url || 'http://localhost:8080';
const lang = args.lang || 'cpp';
const chrome = process.env.CHROME || '/usr/bin/google-chrome';

const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
});
const page = await browser.newPage();
await page.setViewport({ width: Number(args.width || 430), height: 1000, deviceScaleFactor: 2 });

const problems = [];
page.on('pageerror', e => problems.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
page.on('requestfailed', r => problems.push('requestfailed: ' + r.url().slice(0, 90)));

await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
await page.waitForSelector('.wa-run', { timeout: 20000 });

if (lang === 'py') {
    await page.click('.wa-seg button:nth-child(2)');
    await new Promise(r => setTimeout(r, 200));
}
if (args.code) {
    const code = fs.readFileSync(args.code, 'utf8');
    await page.evaluate(text => {
        const ta = document.querySelector('#code');
        ta.value = text;
        ta.dispatchEvent(new Event('input', { bubbles: true }));
    }, code);
}

await page.click('.wa-run');
await page.waitForFunction(
    () => document.querySelector('.wa-summary') && !/بيشتغل/.test(document.querySelector('.wa-run').textContent),
    { timeout: 180000, polling: 400 }
);

const out = await page.evaluate(() => {
    const txt = sel => { const n = document.querySelector(sel); return n ? n.textContent : null; };
    return {
        score: txt('.wa-score-num'),
        verdict: txt('.wa-verdict'),
        basis: txt('.wa-basis'),
        findings: [...document.querySelectorAll('.wa-item')].map(n => n.textContent.slice(0, 240)),
        hero: (txt('.wa-trace') || '').slice(0, 400),
        evidenceRows: document.querySelectorAll('.wa-evidence tr').length - 1,
        clean: (txt('.wa-clean') || '').slice(0, 200)
    };
});

if (args.out) await page.screenshot({ path: args.out, fullPage: true });
console.log(JSON.stringify({ url, lang, problems, out }, null, 1));
await browser.close();
