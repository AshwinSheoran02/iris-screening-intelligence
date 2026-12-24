const fs = require("fs"),
  es = require("esbuild"),
  crypto = require("crypto");
process.chdir(__dirname);
let js = es
  .buildSync({
    entryPoints: ["app.jsx"],
    bundle: true,
    write: false,
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  })
  .outputFiles[0].text.trim();
let css = fs
  .readFileSync("style.css", "utf8")
  .replace(
    "FONT",
    fs
      .readFileSync(
        "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
      )
      .toString("base64"),
  );
fs.writeFileSync(
  "../index.html",
  `<!doctype html><html lang="en"><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${crypto.createHash("sha256").update(js).digest("base64")}'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><meta name=viewport content="width=device-width,initial-scale=1"><title>IRIS · Screening intelligence</title><style>${css}</style><div id="root"></div><script>${js}</script></html>`,
);
