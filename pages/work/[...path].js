import { pageProps } from '../../lib/server';
export { default } from '../../components/PortfolioPage';
export function getServerSideProps(context) {
  return pageProps('work', context);
}
