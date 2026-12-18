'use client';

import { usePlaySurveyCampaign } from '@/lib/usePlaySurveyCampaign';
import styles from '@/app/play-survey/play-survey.module.css';

export default function PlaySurveyAnnouncement() {
  const status = usePlaySurveyCampaign();

  if (status.state !== 'active') return null;

  return (
    <aside className={styles.announcement} aria-label='Family Trivia giveaway'>
      <div>
        <p className={styles.announcementTitle}>Win 12 months free!</p>
        <p>Tell us about your last game for a chance to win a whole year of Family Trivia.</p>
      </div>
      <a className={styles.button} href='/play-survey/?source=web'>
        Show me how <span aria-hidden='true'>→</span>
      </a>
    </aside>
  );
}
