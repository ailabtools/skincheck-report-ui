import Head from 'next/head';
import '../styles/globals.css';
import '../styles/stitch-migrated.css';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Head>
        {['inter-latin', 'newsreader-latin', 'material-symbols-outlined'].map(name => (
          <link
            key={name}
            rel="preload"
            href={'/fonts/' + name + '.woff2'}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
      </Head>
      <Component {...pageProps} />
    </>
  );
}
