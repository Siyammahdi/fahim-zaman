export default {
  poweredByHeader: false,
  devIndicators: false,
  experimental: { cpus: 2 },
  // The local-file database fallback uses the native libSQL client; keep it
  // out of the bundle so its platform binary is shipped as-is. Turso mode
  // uses the pure-JS web client and does not need it.
  serverExternalPackages: ['@libsql/client'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Content-Security-Policy',
            value:
              "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; frame-src 'self' https://www.youtube-nocookie.com https://www.behance.net https://www.instagram.com https://www.facebook.com https://www.tiktok.com https://player.vimeo.com",
          },
        ],
      },
    ];
  },
  async redirects() {
    return ['admin', 'index', 'vlog']
      .map((name) => ({
        source: '/' + name + '.html',
        destination: name === 'index' ? '/' : '/' + name,
        permanent: true,
      }))
      .concat([{ source: '/vlog-:slug.html', destination: '/vlog/:slug', permanent: true }]);
  },
};
