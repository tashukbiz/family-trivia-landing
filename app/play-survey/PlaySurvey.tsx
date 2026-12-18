'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DownloadButtons from '@/components/DownloadButtons';
import { hostedSurveyUrl, lastEntryDate } from '@/lib/play-survey';
import { usePlaySurveyCampaign } from '@/lib/usePlaySurveyCampaign';
import styles from './play-survey.module.css';

const regionNames = new Intl.DisplayNames('en', { type: 'region' });
const formatCountries = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

export default function PlaySurvey() {
  const status = usePlaySurveyCampaign();
  const [search, setSearch] = useState('');
  useEffect(() => setSearch(window.location.search), []);
  // The target arrives after the campaign lookup, later than the browser's initial anchor jump.
  useEffect(() => {
    if (status.state === 'active' && window.location.hash === '#campaign-terms') {
      document.getElementById('campaign-terms')?.scrollIntoView();
    }
  }, [status.state]);

  if (status.state !== 'active') {
    let message = 'The Family Trivia giveaway is currently closed.';
    if (status.state === 'checking') message = 'Checking whether the giveaway is open…';
    if (status.state === 'unavailable') message = 'The giveaway is temporarily unavailable. Please try again later.';
    return (
      <section className={styles.message} aria-labelledby='survey-status-heading'>
        <h1 id='survey-status-heading'>Family Trivia giveaway</h1>
        <p role='status'>{message}</p>
        <Link className={styles.textLink} href='/'>Back to Family Trivia</Link>
      </section>
    );
  }

  const { campaign } = status;
  const countries = campaign.countries
    .map((code) => ({ code, name: regionNames.of(code) ?? code }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const eligibleCountries = formatCountries.format(countries.map(({ name }) => name));

  return (
    <>
      <section className={styles.hero} aria-labelledby='survey-heading'>
        <div>
          <p className={styles.eyebrow}>Family Trivia giveaway</p>
          <h1 id='survey-heading'>Win <span>12 months free!</span></h1>
          <p className={styles.lead}>
            Complete our short survey about your last game to enter the draw.
            We’ll pick one winner at random. Already subscribed? You can enter too.
          </p>
          <div className={styles.heroActions}>
            <a className={styles.button} href={hostedSurveyUrl(campaign.formUrl, search)} referrerPolicy='no-referrer'>
              Take the player survey <span aria-hidden='true'>↗</span>
            </a>
          </div>
          <a className={styles.newLink} href='#download-app'>New here? Get the app</a>
        </div>
        <aside className={styles.offer} aria-labelledby='eligibility-heading'>
          <h2 id='eligibility-heading'>Who can enter?</h2>
          <p>Open to adults aged 18 or older in eligible countries.</p>
          <dl>
            <div>
              <dt>Enter by</dt>
              <dd>{lastEntryDate(campaign.endsAt)}</dd>
            </div>
          </dl>
          <details className={styles.countries}>
            <summary>See eligible countries</summary>
            <p>{eligibleCountries}</p>
          </details>
          <a className={styles.textLink} href='#campaign-terms'>Read the official rules and privacy notice</a>
        </aside>
      </section>

      <aside className={styles.help} aria-label='Survey and draw information'>
        <section id='download-app' className={styles.helpCard} aria-labelledby='new-heading'>
          <h2 id='new-heading'>New to Family Trivia?</h2>
          <p>Download Family Trivia and play a game. No purchase is required to enter the draw.</p>
          <p>After your game, come back to this page and tap <strong>Take the player survey</strong>.</p>
          <DownloadButtons
            placement='web-play-survey'
            iosLabel='App Store'
            androidLabel='Google Play'
            containerClassName={styles.storeLinks}
            buttonClassName={styles.storeButton}
          />
        </section>
        <section className={styles.helpCard} aria-labelledby='winner-heading'>
          <h2 id='winner-heading'>What if I win?</h2>
          <p>We’ll email you when you submit the survey. If you win, we’ll be in touch again to arrange your free year. If you already subscribe, you’ll keep the time you’ve paid for.</p>
        </section>
      </aside>

      <section className={styles.terms} id='campaign-terms' aria-labelledby='terms-heading'>
        <h2 id='terms-heading'>Campaign terms</h2>
        <details>
          <summary>Official rules and prize</summary>
          <p>{campaign.rules}</p>
          <p>Questions? <a className={styles.textLink} href='mailto:familytrivia.app@gmail.com'>Contact Family Trivia</a></p>
        </details>
        <details>
          <summary>Campaign privacy notice</summary>
          <p>{campaign.privacy}</p>
        </details>
      </section>
    </>
  );
}
