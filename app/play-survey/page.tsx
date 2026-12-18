import Image from 'next/image';
import Link from 'next/link';
import { buildPageMetadata } from '@/lib/seo';
import PlaySurvey from './PlaySurvey';
import styles from './play-survey.module.css';

export const metadata = buildPageMetadata({
  title: 'Player Giveaway | Family Trivia',
  description: 'See whether the Family Trivia giveaway is open, who can enter and how to take part.',
  path: '/play-survey/',
});

export default function PlaySurveyPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href='/'>
          <Image src='/favicon.ico' alt='' width={32} height={32} />
          Family Trivia
        </Link>
      </header>
      <main className={styles.main}>
        <PlaySurvey />
      </main>
      <footer className={styles.footer}>
        <Link href='/'>Family Trivia home</Link>
        <Link href='/privacy'>Site privacy policy</Link>
      </footer>
    </div>
  );
}
