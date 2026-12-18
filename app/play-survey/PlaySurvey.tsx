'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import DownloadButtons from '@/components/DownloadButtons';
import {
  buildCampaignEntry,
  campaignEndpoint,
  campaignRemaining,
  type CampaignEntry,
} from '@/lib/play-survey';
import { usePlaySurveyCampaign } from '@/lib/usePlaySurveyCampaign';
import styles from './play-survey.module.css';

const ageBands = ['18–24', '25–34', '35–44', '45–54', '55–64', '65+', 'Prefer not to say'];
const roles = ['Parent or guardian', 'Grandparent', 'Other relative', 'Friend', 'Other', 'Prefer not to say'];
const players = ['Just me', 'Other adults', 'Teens', 'Kids aged 6–12'];
const playStyles = ['Passed the phone', 'One person read aloud', 'Played solo', 'Other'];

const closingDate = new Intl.DateTimeFormat('en', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'UTC',
});
const regionNames = new Intl.DisplayNames('en', { type: 'region' });
const formatCountries = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

export default function PlaySurvey() {
  const status = usePlaySurveyCampaign();
  const [kind, setKind] = useState<CampaignEntry['kind']>('survey');
  const [someoneElse, setSomeoneElse] = useState(false);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState<CampaignEntry['kind']>();
  const [closedCampaignId, setClosedCampaignId] = useState<string>();
  const [error, setError] = useState('');
  const submission = useRef(false);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const campaign = status.state === 'active' ? status.campaign : undefined;

  useEffect(() => {
    if (sent) confirmation.current?.focus();
  }, [sent]);

  function selectKind(next: CampaignEntry['kind']) {
    if (submission.current) return;
    setError('');
    setKind(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!campaign || submission.current || sent || closedCampaignId === campaign.id) return;
    if (campaignRemaining(campaign) <= 0) {
      setClosedCampaignId(campaign.id);
      return;
    }

    const data = new FormData(event.currentTarget);
    const entry = buildCampaignEntry(data, campaign.id, kind, window.location.search);
    if (!entry.adult || !entry.accepted || !campaign.countries.includes(entry.country)) {
      setError('Confirm that you’re 18 or older, choose an eligible country and accept the campaign terms.');
      return;
    }
    if (entry.answers) {
      if (!entry.answers.reason || !entry.answers.occasion) {
        setError('Tell us what made you install Family Trivia and where you played your last game.');
        return;
      }
      if (entry.answers.players.length === 0) {
        setError('Choose who played your last game.');
        return;
      }
    }

    submission.current = true;
    setPending(true);
    setError('');

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch(`${campaignEndpoint}/entries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
        signal: controller.signal,
      });

      if (response.status === 201) {
        const result: unknown = await response.json();
        if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true) {
          throw new Error('Unexpected entry response');
        }
        setSent(kind);
      } else if (response.status === 410) {
        setClosedCampaignId(campaign.id);
      } else if (response.status === 429) {
        setError('Too many attempts. Wait a moment, then try again.');
      } else if (response.status === 400) {
        setError('Check your answers, eligibility and email address, then try again.');
      } else {
        throw new Error('Could not submit entry');
      }
    } catch {
      setError('We couldn’t confirm your entry. Please try again.');
    } finally {
      window.clearTimeout(timeout);
      submission.current = false;
      setPending(false);
    }
  }

  if (sent) {
    return (
      <section className={styles.message} aria-labelledby='confirmation-heading'>
        <h1 id='confirmation-heading' ref={confirmation} tabIndex={-1}>
          {sent === 'survey' ? 'Thanks for sharing how you play!' : 'Your draw entry is in!'}
        </h1>
        {sent === 'survey' ? (
          <>
            <p>We received your survey and draw entry. We’ll email you instructions for claiming your free month.</p>
            <p>Whether you’re a new or existing subscriber, you can find <strong>Copy support ID</strong> under <strong>About &amp; settings</strong> in the app if we ask for it.</p>
          </>
        ) : (
          <p>We received your entry for the 12-month prize. We’ll use your email to administer the draw and contact the winner.</p>
        )}
        <Link className={styles.textLink} href='/'>Back to Family Trivia</Link>
      </section>
    );
  }

  if (!campaign || closedCampaignId === campaign.id) {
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
            Tell us about your last game. Every valid player survey earns one free month of Family
            Trivia, plus a chance to win 12 extra months. Already subscribed? You can take part too.
          </p>
          <div className={styles.heroActions}>
            <a className={styles.button} href='#entry' onClick={() => selectKind('survey')}>
              Take the player survey <span aria-hidden='true'>↓</span>
            </a>
            <a className={styles.textLink} href='#entry' onClick={() => selectKind('draw')}>
              Enter the draw for free
            </a>
          </div>
          <a className={styles.newLink} href='#download-app'>New here? Get the app</a>
        </div>
        <aside className={styles.offer} aria-labelledby='eligibility-heading'>
          <h2 id='eligibility-heading'>Who can enter?</h2>
          <p>Open to adults aged 18 or older in eligible countries.</p>
          <dl>
            <div>
              <dt>Entries close</dt>
              <dd><time dateTime={campaign.endsAt.toISOString()}>{closingDate.format(campaign.endsAt)} UTC</time></dd>
            </div>
          </dl>
          <details className={styles.countries}>
            <summary>See eligible countries</summary>
            <p>{eligibleCountries}</p>
          </details>
          <a className={styles.textLink} href='#campaign-terms'>Read the official rules and privacy notice</a>
        </aside>
      </section>

      <div className={styles.layout}>
        <section id='entry' className={styles.entry} aria-labelledby='entry-heading'>
          <div className={styles.entryIntro}>
            <h2 id='entry-heading'>{kind === 'survey' ? 'Your last game' : 'Free draw entry'}</h2>
            <p>
              {kind === 'survey'
                ? 'Please answer about a game you played. Leave out children’s names and any other identifying details.'
                : 'Enter for a chance to win 12 months of Family Trivia. Each eligible entry has the same odds. The free month is a reward for completing a valid player survey.'}
            </p>
          </div>
          <form onSubmit={submit} aria-busy={pending} key={campaign.id}>
            <fieldset disabled={pending} className={styles.fields}>
              <label className={styles.check}>
                <input type='checkbox' name='adult' required />
                <span>I am 18 or older.</span>
              </label>
              <div className={styles.contact}>
                <label className={styles.field}>
                  Country
                  <select name='country' defaultValue='' required autoComplete='country'>
                    <option value='' disabled>Select your country</option>
                    {countries.map(({ code, name }) => (
                      <option key={code} value={code}>{name}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.field}>
                  Your email address
                  <input
                    type='email'
                    name='email'
                    required
                    maxLength={254}
                    autoComplete='email'
                    aria-describedby='email-purpose'
                  />
                </label>
              </div>
              <p className={styles.hint} id='email-purpose'>
                {kind === 'survey'
                  ? 'We use your email to send your reward instructions and administer the draw. No mailing list.'
                  : 'We use your email to administer the draw and contact the winner. No mailing list.'}
              </p>

              <fieldset disabled={kind === 'draw'} hidden={kind === 'draw'} className={styles.questions}>
                <div className={styles.contact}>
                  <label className={styles.field}>
                    Your age range
                    <select name='age' defaultValue='' required>
                      <option value='' disabled>Select an age range</option>
                      {ageBands.map((age) => <option key={age}>{age}</option>)}
                    </select>
                  </label>
                  <label className={styles.field}>
                    Your role
                    <select name='role' defaultValue='' required>
                      <option value='' disabled>Select a role</option>
                      {roles.map((role) => <option key={role}>{role}</option>)}
                    </select>
                  </label>
                </div>
                <div>
                  <label className={styles.field}>
                    What made you install Family Trivia?
                    <textarea name='reason' maxLength={500} rows={2} required={!someoneElse} disabled={someoneElse} />
                  </label>
                  <label className={`${styles.check} ${styles.subCheck}`}>
                    <input
                      type='checkbox'
                      name='someoneElse'
                      checked={someoneElse}
                      onChange={(event) => setSomeoneElse(event.target.checked)}
                    />
                    <span>Someone else installed it.</span>
                  </label>
                </div>
                <label className={styles.field}>
                  Where were you the last time you played, and what was happening?
                  <textarea name='occasion' maxLength={500} rows={3} required />
                </label>
                <fieldset className={styles.choiceGroup}>
                  <legend>Who played that time?</legend>
                  <p className={styles.hint}>Select everyone who played.</p>
                  <div className={styles.choiceOptions}>
                    {players.map((player) => (
                      <label key={player} className={styles.check}>
                        <input type='checkbox' name='players' value={player} />
                        <span>{player}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className={styles.choiceGroup}>
                  <legend>How did you play?</legend>
                  <div className={styles.choiceOptions}>
                    {playStyles.map((style) => (
                      <label key={style} className={styles.check}>
                        <input type='radio' name='style' value={style} required />
                        <span>{style}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className={styles.field}>
                  <span>What’s one thing you’d add or change? <span className={styles.optional}>(optional)</span></span>
                  <textarea name='suggestion' maxLength={500} rows={2} />
                </label>
              </fieldset>

              <div className={styles.consent}>
                <p className={styles.hint}>
                  Review the <a href='#campaign-terms'>official rules and campaign privacy notice</a>.
                </p>
                <label className={styles.check}>
                  <input type='checkbox' name='accepted' required />
                  <span>I agree to the official rules and acknowledge the campaign privacy notice.</span>
                </label>
              </div>
              {error && <p className={styles.error} role='alert'>{error}</p>}
              <button className={styles.button} type='submit'>
                {pending ? 'Submitting…' : kind === 'survey' ? 'Submit survey' : 'Enter the draw'}
              </button>
            </fieldset>
          </form>
        </section>

        <aside className={styles.help} aria-label='Survey and draw information'>
          <section id='download-app' className={styles.helpCard} aria-labelledby='new-heading'>
            <h2 id='new-heading'>New to Family Trivia?</h2>
            <p>Download Family Trivia. If you see <strong>Start playing for free</strong> on the subscription screen, you can start a free trial without a card.</p>
            <p>After your first game, tap <strong>Win 12 months free!</strong> on the final scoreboard to come back here and take the survey.</p>
            <DownloadButtons
              placement='web-play-survey'
              iosLabel='App Store'
              androidLabel='Google Play'
              containerClassName={styles.storeLinks}
              buttonClassName={styles.storeButton}
            />
          </section>
          <section className={styles.helpCard} aria-labelledby='draw-heading'>
            <h2 id='draw-heading'>Free entry to the draw</h2>
            <p>Enter for the 12-month prize with the same odds. No purchase, download or survey required.</p>
            <a className={styles.textLink} href='#entry' onClick={() => selectKind(kind === 'draw' ? 'survey' : 'draw')}>
              {kind === 'draw' ? 'Back to the survey' : 'Enter the draw only'} <span aria-hidden='true'>→</span>
            </a>
          </section>
          <section className={styles.helpCard} aria-labelledby='reward-heading'>
            <h2 id='reward-heading'>Getting your reward</h2>
            <p>We’ll email instructions for claiming your free month after we review your survey. Already subscribed? Your free time comes after the period you’ve paid for. Keep your current plan. If we ask for your support ID, open <strong>About &amp; settings</strong> and tap <strong>Copy support ID</strong>.</p>
          </section>
        </aside>
      </div>

      <section className={styles.terms} id='campaign-terms' aria-labelledby='terms-heading'>
        <h2 id='terms-heading'>Campaign terms</h2>
        <details>
          <summary>Official rules and prize value</summary>
          <p>{campaign.rules}</p>
        </details>
        <details>
          <summary>Campaign privacy notice</summary>
          <p>{campaign.privacy}</p>
        </details>
      </section>
    </>
  );
}
