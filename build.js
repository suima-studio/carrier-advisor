// index.src.html（編集用）から index.html（公開用）を作るスクリプト
// 使い方: node build.js
// JSXを前もって変換しておくことで、閲覧時にブラウザでBabel（約2.8MB）を読み込まずに済む。
const fs = require("fs");
const path = require("path");
const https = require("https");

const dir = __dirname;
const SRC = path.join(dir, "index.src.html");
const OUT = path.join(dir, "index.html");
const BABEL_URL = "https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.23.2/babel.min.js";
const BABEL_TAG = `<script src="${BABEL_URL}"></script>`;
const BABEL_CACHE = process.env.BABEL_PATH || path.join(require("os").tmpdir(), "babel-standalone-7.23.2.min.js");

function download(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      if (res.statusCode !== 200) return reject(new Error("download failed: " + res.statusCode));
      const f = fs.createWriteStream(dest);
      res.pipe(f);
      f.on("finish", () => f.close(resolve));
    }).on("error", reject);
  });
}

(async () => {
  if (!fs.existsSync(BABEL_CACHE)) await download(BABEL_URL, BABEL_CACHE);
  const Babel = require(BABEL_CACHE);
  const html = fs.readFileSync(SRC, "utf8");

  const open = '<script type="text/babel">';
  const start = html.indexOf(open);
  const end = html.indexOf("</script>", start);
  if (start < 0 || end < 0) throw new Error("text/babel script not found");
  if (!html.includes(BABEL_TAG)) throw new Error("babel script tag not found");

  const jsx = html.slice(start + open.length, end);
  const js = Babel.transform(jsx, { presets: ["react"], comments: false }).code;

  const out = html.slice(0, start) +
    "<!-- このファイルは build.js で自動生成。編集は index.src.html で行うこと -->\n  <script>\n" + js + "\n  </script>" +
    html.slice(end + "</script>".length);
  fs.writeFileSync(OUT, out.replace(BABEL_TAG + "\n", "").replace(BABEL_TAG, ""));
  console.log(`built index.html (${fs.statSync(OUT).size} bytes) from index.src.html`);
})().catch(e => { console.error(e.message); process.exit(1); });
