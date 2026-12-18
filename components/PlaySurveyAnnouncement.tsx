'use client';

import { usePlaySurveyCampaign } from '@/lib/usePlaySurveyCampaign';
import styles from '@/app/play-survey/play-survey.module.css';

export default function PlaySurveyAnnouncement() {
  const status = usePlaySurveyCampaign();

  if (status.state !== 'active') return null;

  return (
    <aside className={styles.announcement} aria-label='Family Trivia player survey'>
      <div>
        <p className={styles.announcementTitle}>Played Family Trivia?</p>
        <p>Tell us about your last game to get one month of Premium and a chance to win 12 more. For eligible adults 18+.</p>
      </div>
      <a className={styles.button} href='/play-survey/?source=web'>
        Take the survey <span aria-hidden='true'>→</span>
      </a>
    </aside>
  );
}
