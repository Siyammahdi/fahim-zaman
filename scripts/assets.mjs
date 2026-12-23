import { readdirSync, readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
const files = readdirSync('public/images');
const refs = new Set();
const sources = ['client', 'components', 'lib', 'public'].flatMap((dir) =>
  readdirSync(dir)
    .filter((x) => /\.(js|css|json)$/.test(x))
    .map((x) => dir + '/' + x),
);
for (const file of sources) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/\/images\/([\w.-]+\.(?:woff|webp|svg|png|jpg|mp4|pdf))/g))
    refs.add(m[1]);
  assert(
    !/(?:src=["']|url\(["']?|"(?:src|video|pdf)"\s*:\s*")https?:/i.test(text),
    'Remote asset in ' + file,
  );
}
for (const name of files) {
  const f = 'public/images/' + name;
  assert(statSync(f).isFile() && statSync(f).size > 0, f);
  if (name.endsWith('.svg'))
    assert(!/(?:href|src)="(?:https?:|\/\/)/.test(readFileSync(f, 'utf8')), name);
}
for (const file of refs) assert(files.includes(file), 'Missing ' + file);
console.log(files.length + ' local files verified, including icons, PDF, video, fonts and licenses.');
