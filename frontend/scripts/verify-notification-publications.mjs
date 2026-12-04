import {readFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';
import {verifyPublicationCandidates} from '../lib/publication-proof.mjs';
import {publishVerifiedEntries} from '../server/publication-writer.mjs';
import {navigationItems} from '../lib/main-navigation.mjs';

const [candidatePath, mode] = process.argv.slice(2);
if (!candidatePath) throw new Error('Pfad zur JSON-Datei der Veröffentlichungskandidaten erforderlich.');
const readJson = async path => JSON.parse(await readFile(path,'utf8'));
const [candidates,previous,manifest,data] = await Promise.all([
  readJson(candidatePath),
  readJson(new URL('../lib/publications.json', import.meta.url)),
  readJson(new URL('../../asset-integrity.json', import.meta.url)),
  readFile(new URL('../lib/data.ts', import.meta.url),'utf8')
]);
const sections = Array.from(data.split('\n')[0].matchAll(/\{id:'([^']+)',label:'[^']+',short:'([^']+)'/g), ([,id,short]) => ({id,short}));
const topicIds = navigationItems(sections).map(item => item.id);
let browser;
try {
  const result = await verifyPublicationCandidates({
    candidates, previous, manifest, topicIds,
    readAsset: async url => {
      const response = await fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error('Öffentliche Datei nicht abrufbar.');
      return Buffer.from(await response.arrayBuffer());
    },
    readContent: async (url, expected) => {
      browser ??= await chromium.launch({executablePath:process.env.CHROMIUM_PATH || await chromiumBinary.executablePath(),args:chromiumBinary.args});
      const page = await browser.newPage({serviceWorkers:'block'});
      try {
        const response = await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:15000});
        if (!response?.ok() || page.url() !== url.href) throw new Error('Öffentliches Linkziel nicht erreichbar.');
        return await page.locator('#main').filter({hasText:expected}).innerText({timeout:15000});
      } finally { await page.close(); }
    }
  });
  if (mode === '--apply') {
    const count = await publishVerifiedEntries({
      entries:result.slice(previous.length), projectId:process.env.PUBLICATION_FIREBASE_PROJECT,
      apiKey:process.env.PUBLICATION_FIREBASE_API_KEY, email:process.env.PUBLICATION_FIREBASE_EMAIL,
      password:process.env.PUBLICATION_FIREBASE_PASSWORD
    });
    console.log(`Neue öffentliche Registereinträge: ${count}`);
  } else console.log(JSON.stringify(result,null,2));
} finally { await browser?.close(); }
