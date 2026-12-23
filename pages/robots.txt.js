import { origin } from '../lib/store';
export function getServerSideProps({ res }) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end(
    'User-agent: *\nDisallow: /admin\nDisallow: /api/\nAllow: /api/uploads/\nSitemap: ' +
      origin() +
      '/sitemap.xml\n',
  );
  return { props: {} };
}
export default function Robots() {
  return null;
}
