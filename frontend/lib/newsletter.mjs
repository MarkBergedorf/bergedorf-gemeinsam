export const newsletterPrivacyUrl = 'https://markbergedorf.github.io/bergedorf-gemeinsam/#datenschutz';

const berlinDay = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Berlin'
});

export function newsletterPeriod(date, frequency) {
  const localDay = berlinDay.format(new Date(date));
  if (frequency === 'daily') return localDay;
  if (frequency === 'monthly') return localDay.slice(0, 7);
  if (frequency === 'weekly') {
    const monday = new Date(localDay + 'T00:00:00Z');
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    return monday.toISOString().slice(0, 10);
  }
  throw new Error('Unbekannter Zusammenfassungszeitraum');
}

const escape = value => String(value).replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[character]);

export function renderNewsletter({rows, topicLabels, logoUrl, period, settingsUrl, unsubscribeUrl, operator}) {
  if (!rows.length) return null;
  const site = 'Bergedorf gemeinsam';
  const subject = `${site} – Ihre Neuigkeiten (${period})`;
  const sections = new Map();
  for (const row of rows) {
    const topic = topicLabels.get(row.topics[0]);
    if (!sections.has(topic)) sections.set(topic, []);
    sections.get(topic).push(row);
  }
  const formatDate = value => berlinDay.format(new Date(value));
  const link = href => new URL(href, settingsUrl).href;
  const actions = [
    ['Persönliche Einstellungen verwalten', settingsUrl],
    ['Newsletter abbestellen', unsubscribeUrl],
    ['Datenschutzerklärung', newsletterPrivacyUrl]
  ];
  return {
    subject,
    text: [
      subject, 'Guten Tag,', 'hier finden Sie die Neuigkeiten aus Ihren ausgewählten Themenbereichen.',
      ...Array.from(sections, ([topic, entries]) => [
        topic, ...entries.map(row => `${row.title} (${formatDate(row.publishedAt)})\n${row.summary}\n${link(row.href)}`)
      ].join('\n\n')),
      ...actions.map(([label, url]) => `${label}: ${url}`), operator
    ].join('\n\n'),
    html: `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;background:#f4f6f7;color:#182b3a;font:16px/1.5 Arial,sans-serif">
<main style="max-width:620px;margin:auto;background:#fff;padding:24px">
<h1>${escape(site)}</h1>${logoUrl ? `<img src="${escape(logoUrl)}" width="72" alt="">` : ''}
<p>Veröffentlichungszeitraum: ${escape(period)}</p>
<p>Guten Tag, hier finden Sie die Neuigkeiten aus Ihren ausgewählten Themenbereichen.</p>
${Array.from(sections, ([topic, entries]) => `<h2>${escape(topic)}</h2>` +
  entries.map(row => `<article><h3><a href="${escape(link(row.href))}">${escape(row.title)}</a></h3><p>${escape(formatDate(row.publishedAt))}</p><p>${escape(row.summary)}</p></article>`).join('')).join('')}
<hr><p>${actions.map(([label,url]) => `<a href="${escape(url)}">${escape(label)}</a>`).join('<br>')}</p><p>${escape(operator)}</p>
</main></body></html>`
  };
}
