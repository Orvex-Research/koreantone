/** After the site is online: tells the search engines that listen (Bing, Yandex, Naver, Seznam) which pages changed. The key is public, it only proves that the note comes from this site. */
import { existsSync, readFileSync } from "node:fs";
const file = new URL("./changed.json", import.meta.url), key = "c4b81f0a6d2e4f7b9a35d8e17c60b2f9"; if (!existsSync(file)) process.exit(0);
const urlList = JSON.parse(readFileSync(file, "utf8")), host = new URL(urlList[0]).host; if (/github\.io$|localhost|127\./.test(host)) process.exit(0);
const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host, key, keyLocation: `${new URL(urlList[0]).origin}/${key}.txt`, urlList }), signal: AbortSignal.timeout(20_000) }).catch((e) => ({ status: e.message }));
console.log(`IndexNow: ${urlList.length} pages, answer ${r.status}`);
