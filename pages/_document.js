import Document, { Html, Head, Main, NextScript } from 'next/document';

export default class PortfolioDocument extends Document {
  render() {
    const page = this.props.__NEXT_DATA__.page;
    const styles =
      page === '/admin'
        ? ['admin', 'cv']
        : page.startsWith('/vlog')
          ? ['portfolio', 'journal']
          : ['portfolio', 'cv', 'work'];

    return (
      <Html lang="en">
        <Head>
          {styles.map((css) => (
            <link key={css} rel="stylesheet" href={'/' + css + '.css'} />
          ))}
        </Head>
        <body id="top">
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
