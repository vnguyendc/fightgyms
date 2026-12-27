const HOST = "www.findfightgyms.com";
const KEY = "7eb4259abb064a29a7421b4ef8e9b9db";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_URL = `https://${HOST}/sitemap.xml`;
const INDEXNOW_URL = "https://api.indexnow.org/indexnow";
const BATCH_SIZE = 10000;

const dryRun = process.argv.includes("--dry-run");

function fail(message) {
  console.error(message);
  process.exit(1);
}

function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1].trim()).filter(Boolean);
}

const sitemapRes = await fetch(SITEMAP_URL);
if (!sitemapRes.ok) fail(`sitemap fetch failed: ${sitemapRes.status}`);
const urlList = sitemapUrls(await sitemapRes.text());

const keyRes = await fetch(KEY_LOCATION);
const keyBody = (await keyRes.text()).trim();
if (!keyRes.ok || keyBody !== KEY) fail(`key file check failed: ${keyRes.status}`);

console.log(urlList.length);

if (dryRun) process.exit(0);

for (let i = 0; i < urlList.length; i += BATCH_SIZE) {
  const chunk = urlList.slice(i, i + BATCH_SIZE);
  const res = await fetch(INDEXNOW_URL, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: chunk,
    }),
  });
  console.log(res.status);
  if (res.status >= 400) process.exit(1);
}
