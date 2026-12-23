import { Work } from '../lib/work';
import { draft } from './tools';
export function mount(initial) {
  const root = document.getElementById('showcase');
  const preview = new URLSearchParams(location.search).has('draft');
  const site = Work.prepare((preview && draft()) || initial);
  document.documentElement.style.setProperty('--lime', site.theme.accent);
  document.documentElement.style.setProperty('--text', site.theme.heading);
  if (preview) {
    const c = site.categories.find((c) => c.key === root.dataset.cat);
    const p = c?.projects.find((p) => p.key === root.dataset.project);
    root.innerHTML = c ? Work.render(site, c, p, true) : '<a href="/#my-work">Return to My Work</a>';
  }
  Work.bind(root);
}
