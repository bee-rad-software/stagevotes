'use client';
import HostCatalog from '@/components/catalog/HostCatalog';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SVShell from '@/components/ui/SVShell';
import {
  Building2,
  CircleCheck,
  CreditCard,
  ExternalLink,
  HandCoins,
  ImageIcon,
  LoaderCircle,
  LogOut,
  QrCode,
  Radio,
  Save,
  Trash2,
} from 'lucide-react';

export default function AccountPage() {
  const [accountId, setAccountId] = useState('');
  const [venues, setVenues] = useState<{id:string;name:string}[]>([]);
  const [venueLoadError, setVenueLoadError] = useState(false);
  const [name, setName] = useState('');
  const [subscriptionStatus, setSubscriptionStatus] = useState('');
  const [hasSubscription, setHasSubscription] = useState(false);
  const manageExistingBilling = ['active', 'trialing', 'past_due', 'unpaid', 'paused'].includes(subscriptionStatus) || (subscriptionStatus === 'incomplete' && hasSubscription);
  const [venmoUrl, setVenmoUrl] = useState('');
  const [cashappUrl, setCashappUrl] = useState('');
  const [applePayUrl, setApplePayUrl] = useState('');
  const [tipsEnabled, setTipsEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const router = useRouter();
  const [logoUrl, setLogoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [staticSignupQr, setStaticSignupQr] = useState(true);
  const [staticJudgeQr, setStaticJudgeQr] = useState(true);
  const [staticPeopleQr, setStaticPeopleQr] = useState(true);
  const [karafunChannel, setKarafunChannel] = useState('');
  const [singaEnabled, setSingaEnabled] = useState(false);
  const [
  maxQueuedSongsPerSinger,
  setMaxQueuedSongsPerSinger,
] = useState(3);

  useEffect(() => {
    loadAccount();
  }, []);

  async function loadAccount() {
    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      window.location.href = '/login';
      return;
    }

    const { data: accountUser, error: accountUserError } = await supabase
      .from('account_users')
      .select('account_id')
      .eq('user_id', userData.user.id)
      .single();

    if (accountUserError || !accountUser) {
      setMessage('Unable to find your account.');
      return;
    }

    const { data: account, error: accountError } = await supabase
      .from('accounts')
.select('id, name, subscription_status, stripe_subscription_id, tips_enabled, venmo_url, cashapp_url, apple_pay_url, logo_url, static_signup_qr, static_judge_qr, static_people_qr, max_songs_per_singer, karafun_channel, singa_enabled')      .eq('id', accountUser.account_id)
      .single();

    if (accountError || !account) {
      setMessage('Unable to load account settings.');
      return;
    }

    const {data: venueRows, error: venueError} = await supabase.from('venues').select('id,name').eq('account_id', account.id).is('deleted_at', null).order('name');
    setVenues(venueRows || []);
    setVenueLoadError(Boolean(venueError));
    setAccountId(account.id);
    setName(account.name || '');
    setSubscriptionStatus(account.subscription_status || '');
    setHasSubscription(Boolean(account.stripe_subscription_id));
    setTipsEnabled(account.tips_enabled || false);
    setVenmoUrl(account.venmo_url || '');
    setCashappUrl(account.cashapp_url || '');
    setApplePayUrl(account.apple_pay_url || '');
    setLogoUrl(account.logo_url || '');
    setStaticSignupQr(account.static_signup_qr ?? true);
    setStaticJudgeQr(account.static_judge_qr ?? true);
    setStaticPeopleQr(account.static_people_qr ?? true);
    setMaxQueuedSongsPerSinger(
  account.max_songs_per_singer ?? 3
);
    setKarafunChannel(account.karafun_channel || '');
    setSingaEnabled(account.singa_enabled === true);
  }

  async function saveSettings() {
    setMessage('');

    const { error } = await supabase
      .from('accounts')
      .update({
        name,
        tips_enabled: tipsEnabled,
        venmo_url: venmoUrl,
        cashapp_url: cashappUrl,
        apple_pay_url: applePayUrl,
        static_signup_qr: staticSignupQr,
        static_judge_qr: staticJudgeQr,
        static_people_qr: staticPeopleQr,
        max_songs_per_singer:
  maxQueuedSongsPerSinger,
        karafun_channel: karafunChannel,
        singa_enabled: singaEnabled,
      })
      .eq('id', accountId);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage('Settings saved.');
  }

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = '/login';
  }

  async function manageBilling() {
  if (!accountId) {
    setMessage('Unable to find your StageVotes account.');
    return;
  }

  setMessage('');

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    setMessage('Please sign in again to manage billing.');
    return;
  }

  const response = await fetch(
    manageExistingBilling
      ? '/api/stripe/portal' : '/api/stripe/checkout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({}),
  });

  const data = await response.json();

  if (response.ok && data.url) {
    window.location.href = data.url;
  } else {
    setMessage(
      data.error || 'Unable to open billing portal.'
    );
  }
}
async function uploadLogo(event: React.ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0];

  if (!file || !accountId) return;

  setUploading(true);

  const fileExt = file.name.split('.').pop();
  const fileName = `${accountId}-${Date.now()}.${fileExt}`;

  const { error } = await supabase.storage
    .from('venue-logos')
    .upload(fileName, file, {
  upsert: true,
  cacheControl: '3600',
});

  if (error) {
    setMessage(error.message);
    setUploading(false);
    return;
  }

  const { data } = supabase.storage
    .from('venue-logos')
    .getPublicUrl(fileName);

  setLogoUrl(data.publicUrl);

 const { error: updateError } = await supabase
  .from('accounts')
  .update({ logo_url: data.publicUrl })
  .eq('id', accountId);

if (updateError) {
  setMessage(updateError.message);
  setUploading(false);
  return;
}
  setUploading(false);
  setMessage('Logo uploaded.');
}

async function removeLogo() {
  setMessage('');

  const { error } = await supabase
    .from('accounts')
    .update({ logo_url: null })
    .eq('id', accountId);

  if (error) {
    setMessage(error.message);
    return;
  }

  setLogoUrl('');
  setMessage('Logo removed.');
}

return (
  <SVShell
    title="Account"
    subtitle="Manage your organization, branding, billing, and audience settings."
  >
    <section className="sv-card" style={{marginBottom:20}}>
      <h2>Venue settings</h2>
      <p>Choose a venue to manage its karaoke connection, Tip Your Host links, singer limits, and QR codes.</p>
      <div style={{display:'flex',flexWrap:'wrap',gap:12,margin:'16px 0'}}>
        {venues.map(venue => (
          <div key={venue.id} style={{display:'grid',gap:8}}>
            <Link href={`/account/venues/${venue.id}/settings`} className="sv-button">{venue.name} settings →</Link>
            <Link href={`/account/venues/${venue.id}/settings#host-tips`}>Tip Your Host for {venue.name} →</Link>
          </div>
        ))}
      </div>
      {venueLoadError && <p role="status">Unable to load the venue shortcuts. Open Manage venues to try again.</p>}
      <Link href="/account/venues">Manage venues →</Link>
      <p>Save the channel for the venue where your show takes place, then refresh the show page and click Connect with KaraFun running. Saving settings does not test the live connection.</p>
      <p>Billing and organization details are shared across your venues.</p>
    </section>
    <HostCatalog accountId={accountId} />
    <div
      style={{
        display: 'grid',
        gridTemplateColumns:
          'minmax(0, 1.25fr) minmax(300px, 0.75fr)',
        gap: 20,
        alignItems: 'start',
      }}
    >
      <div
        style={{
          display: 'grid',
          gap: 20,
        }}
      >

       <details className="sv-card">
  <summary style={{cursor:'pointer',fontWeight:700}}>Legacy karaoke defaults · older shows without a venue</summary>
  <p>These controls do not configure venue-linked shows. Use the venue setup links above for your current shows.</p>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      marginBottom: 22,
    }}
  >
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        display: 'grid',
        placeItems: 'center',
        background: 'rgba(56,189,248,0.12)',
        color: '#38bdf8',
      }}
    >
      <Radio size={22} />
    </div>

    <div>
      <h2
        style={{
          margin: 0,
          fontSize: 20,
        }}
      >
        Legacy Karaoke Defaults
      </h2>

      <p
        style={{
          margin: '5px 0 0',
          opacity: 0.65,
          fontSize: 13,
        }}
      >
        Only applies to older shows that have no linked venue.
      </p>
    </div>
  </div>

  <fieldset style={{border:0, padding:0, margin:'0 0 20px', minWidth:0}}>
    <legend style={{fontSize:15, fontWeight:700, marginBottom:12}}>Which karaoke software do you use?</legend>
    <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:12}}>
      {[
        {id:'karafun', name:'KaraFun', description:'Use the KaraFun catalog and connect your remote channel.', selected:!singaEnabled},
        {id:'singa', name:'Singa', description:'Use the Singa catalog and connect your Singa queue.', selected:singaEnabled},
      ].map(option => (
        <label key={option.id} style={{display:'flex', alignItems:'flex-start', gap:12, padding:18, borderRadius:12, border:option.selected?'2px solid #38bdf8':'2px solid #334155', background:option.selected?'rgba(56,189,248,0.10)':'#0b1423', cursor:'pointer'}}>
          <input type="radio" name="karaoke-software" value={option.id} checked={option.selected} onChange={() => setSingaEnabled(option.id === 'singa')} style={{marginTop:5, accentColor:'#38bdf8', width:18, height:18, flexShrink:0}} />
          <span><strong style={{display:'block', fontSize:19, color:'#fff'}}>{option.name}</strong><span style={{display:'block', marginTop:6, fontSize:13, color:'#cbd5e1', lineHeight:1.5}}>{option.description}</span></span>
        </label>
      ))}
    </div>
    <p style={{fontSize:13, color:'#94a3b8', margin:'12px 0 0'}}>Changes here only apply to shows without a linked venue. Save account settings below to keep these legacy defaults.</p>
  </fieldset>
  {singaEnabled && <p style={{fontSize: 13}}>Singers will search the Singa catalog, and Singa controls will appear on the host page.</p>}
  {!singaEnabled && <>
  <label
    htmlFor="karafun-channel"
    style={{
      display: 'block',
      marginBottom: 7,
      fontSize: 13,
      fontWeight: 700,
    }}
  >
    KaraFun Remote Link or Channel
  </label>

  <input
    id="karafun-channel"
    value={karafunChannel}
    onChange={(e) => {
      const value = e.target.value.trim();

      const match = value.match(
        /karafun\.com\/(\d+)/i
      );

      setKarafunChannel(
        match ? match[1] : value
      );
    }}
    placeholder="https://www.karafun.com/111111/"
  />

  <p
    style={{
      margin: '9px 0 0',
      fontSize: 12,
      opacity: 0.6,
      lineHeight: 1.5,
    }}
  >
    This legacy channel is only used for shows without a linked venue. To use it at a venue, copy it into that venue’s settings and save.
  </p>

  {karafunChannel && (
    <div
      style={{
        marginTop: 14,
        padding: '11px 12px',
        borderRadius: 10,
        background: 'rgba(74,222,128,0.1)',
        color: '#4ade80',
        fontSize: 13,
        fontWeight: 700,
      }}
    >
      Legacy channel entered: {karafunChannel} · not a live connection test
    </div>
  )}
  </>}
</details>

        <section className="sv-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 22,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(56,189,248,0.12)',
                color: '#38bdf8',
              }}
            >
              <Building2 size={22} />
            </div>

            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                }}
              >
                Organization
              </h2>

              <p
                style={{
                  margin: '5px 0 0',
                  opacity: 0.65,
                  fontSize: 13,
                }}
              >
                Your venue or company identity inside StageVotes.
              </p>
            </div>
          </div>

          <label
            htmlFor="account-name"
            style={{
              display: 'block',
              marginBottom: 7,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            Account or venue name
          </label>

          <input
            id="account-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your venue or company name"
          />
        </section>

        <section className="sv-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 22,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(249,115,22,0.12)',
                color: '#f97316',
              }}
            >
              <ImageIcon size={22} />
            </div>

            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                }}
              >
                Venue Branding
              </h2>

              <p
                style={{
                  margin: '5px 0 0',
                  opacity: 0.65,
                  fontSize: 13,
                }}
              >
                Add your logo to singer, voting, and display experiences.
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                'minmax(140px, 180px) minmax(0, 1fr)',
              gap: 20,
              alignItems: 'center',
            }}
          >
            <div
              style={{
                minHeight: 140,
                borderRadius: 16,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(255,255,255,0.035)',
                border: '1px dashed rgba(255,255,255,0.16)',
                overflow: 'hidden',
              }}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Venue logo"
                  style={{
                    display: 'block',
                    maxWidth: '100%',
                    maxHeight: 120,
                    objectFit: 'contain',
                    padding: 12,
                  }}
                />
              ) : (
                <div
                  style={{
                    textAlign: 'center',
                    opacity: 0.55,
                    fontSize: 12,
                    padding: 18,
                  }}
                >
                  <ImageIcon
                    size={28}
                    style={{
                      marginBottom: 8,
                    }}
                  />

                  <div>No logo uploaded</div>
                </div>
              )}
            </div>

            <div
              style={{
                display: 'grid',
                gap: 12,
              }}
            >
              <label
                htmlFor="venue-logo"
                style={{
                  display: 'block',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                Upload logo
              </label>

              <input
                id="venue-logo"
                type="file"
                accept="image/*"
                onChange={uploadLogo}
              />

              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  opacity: 0.6,
                  lineHeight: 1.5,
                }}
              >
                Square or horizontal PNG and JPG files work best.
              </p>

              {uploading && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    color: '#38bdf8',
                  }}
                >
                  <LoaderCircle
                    size={16}
                    className="sv-spin"
                  />
                  Uploading logo...
                </div>
              )}

              {logoUrl && (
                <button
                  type="button"
                  className="secondary"
                  onClick={removeLogo}
                  style={{
                    width: 'fit-content',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Trash2 size={16} />
                  Remove Logo
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="sv-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 22,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(192,132,252,0.12)',
                color: '#c084fc',
              }}
            >
              <QrCode size={22} />
            </div>

            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                }}
              >
                Legacy Static QR Defaults
              </h2>

              <p
                style={{
                  margin: '5px 0 0',
                  opacity: 0.65,
                  fontSize: 13,
                }}
              >
                Reuse printed QR codes while StageVotes routes guests to the active show.
              </p>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gap: 10,
            }}
          >
            {[
              {
                label: 'Singer Signup',
                description:
                  'Use one permanent QR code for singer registration.',
                checked: staticSignupQr,
                onChange: setStaticSignupQr,
              },
              {
                label: 'Judge Voting',
                description:
                  'Use one permanent QR code for judge ballots.',
                checked: staticJudgeQr,
                onChange: setStaticJudgeQr,
              },
              {
                label: "People's Choice",
                description:
                  'Use one permanent QR code for audience voting.',
                checked: staticPeopleQr,
                onChange: setStaticPeopleQr,
              },
            ].map((setting) => (
              <label
                key={setting.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  padding: 15,
                  borderRadius: 12,
                  cursor: 'pointer',
                  background: 'rgba(255,255,255,0.035)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div>
                  <strong>{setting.label}</strong>

                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 12,
                      opacity: 0.6,
                    }}
                  >
                    {setting.description}
                  </div>
                </div>

                <input
                  type="checkbox"
                  checked={setting.checked}
                  onChange={(e) =>
                    setting.onChange(e.target.checked)
                  }
                  style={{
                    width: 20,
                    height: 20,
                    margin: 0,
                    flexShrink: 0,
                  }}
                />
              </label>
            ))}
          </div>
        </section>

        <details className="sv-card">
          <summary style={{cursor:'pointer',fontWeight:700}}>Legacy tip links · older shows without a venue</summary>
          <p>These links apply only to older shows without a venue. For venue shows, use the Tip Your Host shortcuts above. Saving these defaults does not change any venue’s tip links.</p>
          <section style={{marginTop:20}}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: tipsEnabled ? 22 : 0,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'rgba(74,222,128,0.12)',
                  color: '#4ade80',
                }}
              >
                <HandCoins size={22} />
              </div>

              <div>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 20,
                  }}
                >
                  Legacy host tips
                </h2>

                <p
                  style={{
                    margin: '5px 0 0',
                    opacity: 0.65,
                    fontSize: 13,
                  }}
                >
                  Show payment links for older shows without a venue.
                </p>
              </div>
            </div>

            <input
              type="checkbox"
              checked={tipsEnabled}
              onChange={(e) => setTipsEnabled(e.target.checked)}
              style={{
                width: 20,
                height: 20,
                margin: 0,
              }}
            />
          </div>

          {tipsEnabled && (
            <div
              style={{
                display: 'grid',
                gap: 16,
              }}
            >
              <div>
                <label
                  htmlFor="venmo-url"
                  style={{
                    display: 'block',
                    marginBottom: 7,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  Venmo URL
                </label>

                <input
                  id="venmo-url"
                  value={venmoUrl}
                  onChange={(e) => setVenmoUrl(e.target.value)}
                  placeholder="https://venmo.com/yourusername"
                />
              </div>

              <div>
                <label
                  htmlFor="cashapp-url"
                  style={{
                    display: 'block',
                    marginBottom: 7,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  Cash App URL
                </label>

                <input
                  id="cashapp-url"
                  value={cashappUrl}
                  onChange={(e) => setCashappUrl(e.target.value)}
                  placeholder="https://cash.app/$yourcashtag"
                />
              </div>

              <div>
                <label
                  htmlFor="apple-pay-url"
                  style={{
                    display: 'block',
                    marginBottom: 7,
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  Apple Pay URL
                </label>

                <input
                  id="apple-pay-url"
                  value={applePayUrl}
                  onChange={(e) => setApplePayUrl(e.target.value)}
                  placeholder="Apple Pay payment link"
                />
              </div>
            </div>
          )}
          </section>
        </details>
      </div>

      <aside
        style={{
          display: 'grid',
          gap: 20,
          position: 'sticky',
          top: 20,
        }}
      >

        <section className="sv-card">
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      marginBottom: 18,
    }}
  >
    <div
      style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        display: 'grid',
        placeItems: 'center',
        background: 'rgba(56,189,248,0.12)',
        color: '#38bdf8',
      }}
    >
      <Building2 size={22} />
    </div>

    <div>
      <h2
        style={{
          margin: 0,
          fontSize: 20,
        }}
      >
        Venues
      </h2>

      <p
        style={{
          margin: '5px 0 0',
          opacity: 0.65,
          fontSize: 13,
        }}
      >
        Add locations and manage their profiles, schedules and QR codes.
      </p>
    </div>
  </div>

  <button
    type="button"
    className="secondary"

    onClick={() => {
      router.push('/account/venues');
    }}
    style={{
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 8,
      cursor: 'pointer',
      opacity: 1,
    }}
  >
    <Building2 size={16} />
    Manage Venues
  </button>

<button
  type="button"
  className="secondary"

  onClick={() => router.push('/account/venues')}
  style={{
    width: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    cursor: 'pointer',
    opacity: 1,
  }}
>
  <Radio size={16} />
  Recurring Shows
</button>

</section>

        <section className="sv-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(250,204,21,0.12)',
                color: '#facc15',
              }}
            >
              <CreditCard size={22} />
            </div>

            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 20,
                }}
              >
                Subscription
              </h2>

              <p
                style={{
                  margin: '5px 0 0',
                  opacity: 0.65,
                  fontSize: 13,
                }}
              >
                Billing and plan management.
              </p>
            </div>
          </div>

          <div
            style={{
              padding: 15,
              borderRadius: 12,
              background: 'rgba(255,255,255,0.035)',
              border: '1px solid rgba(255,255,255,0.08)',
              marginBottom: 14,
            }}
          >
            <div
              style={{
                fontSize: 12,
                opacity: 0.6,
                marginBottom: 6,
              }}
            >
              Current status
            </div>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                borderRadius: 999,
                padding: '6px 10px',
                background:
                  subscriptionStatus === 'active' ||
                  subscriptionStatus === 'trialing'
                    ? 'rgba(74,222,128,0.12)'
                    : 'rgba(248,113,113,0.12)',
                color:
                  subscriptionStatus === 'active' ||
                  subscriptionStatus === 'trialing'
                    ? '#4ade80'
                    : '#f87171',
                fontSize: 12,
                fontWeight: 800,
                textTransform: 'capitalize',
              }}
            >
              <CircleCheck size={14} />
              {subscriptionStatus || 'Unknown'}
            </span>
          </div>

          <button
            type="button"
            className="secondary"
            onClick={manageBilling}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <ExternalLink size={16} />
            {manageExistingBilling ? 'Manage Subscription' : 'Subscribe'}
          </button>
          <p><a href="/trivia">Music Trivia add-on →</a></p>
          {subscriptionStatus === 'trialing' && <p style={{ fontSize: 13, lineHeight: 1.5 }}>To continue after your trial, add a payment method under Manage Subscription. Without one, your trial expires without a charge.</p>}
        </section>

        <section className="sv-card">
  <div>
    <h2
      style={{
        margin: 0,
        fontSize: 20,
      }}
    >
      Legacy Singer Queue Limit
    </h2>

    <p
      style={{
        margin: '7px 0 18px',
        opacity: 0.65,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      Choose how many active songs each singer
      can have in the queue at one time. Hosts
      can still add additional songs manually.
    </p>
  </div>

  <label
    htmlFor="max-queued-songs"
    style={{
      display: 'grid',
      gap: 8,
    }}
  >
    <strong>
      Maximum queued songs per singer
    </strong>

    <select
      id="max-queued-songs"
      value={maxQueuedSongsPerSinger}
      onChange={(event) =>
        setMaxQueuedSongsPerSinger(
          Number(event.target.value)
        )
      }
      style={{
        width: '100%',
        padding: '12px 14px',
        borderRadius: 10,
        border:
          '1px solid rgba(255,255,255,0.12)',
        background: '#111827',
        color: 'white',
        fontSize: 15,
      }}
    >
      {Array.from(
        { length: 10 },
        (_, index) => index + 1
      ).map((limit) => (
        <option
          key={limit}
          value={limit}
        >
          {limit}{' '}
          {limit === 1 ? 'song' : 'songs'}
        </option>
      ))}
    </select>
  </label>

  <p
    style={{
      margin: '10px 0 0',
      color: '#7dd3fc',
      fontSize: 13,
      lineHeight: 1.5,
    }}
  >
    Completed, skipped, and removed songs do
    not count toward this limit.
  </p>
</section>

        <section className="sv-card">
          <h2
            style={{
              margin: 0,
              fontSize: 20,
            }}
          >
            Save Changes
          </h2>

          <p
            style={{
              margin: '7px 0 18px',
              opacity: 0.65,
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            Save changes to your organization, QR codes, and host payment settings.
          </p>

          <button
            type="button"
            onClick={saveSettings}
            disabled={!accountId}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              background: '#f97316',
              color: 'white',
              border: 'none',
              borderRadius: 10,
              padding: '12px 16px',
              fontWeight: 800,
              cursor: accountId ? 'pointer' : 'not-allowed',
              opacity: accountId ? 1 : 0.55,
            }}
          >
            <Save size={17} />
            Save Settings
          </button>

          {message && (
            <div
              style={{
                marginTop: 14,
                borderRadius: 10,
                padding: '11px 12px',
                background:
                  message.toLowerCase().includes('saved') ||
                  message.toLowerCase().includes('uploaded') ||
                  message.toLowerCase().includes('removed')
                    ? 'rgba(74,222,128,0.1)'
                    : 'rgba(248,113,113,0.1)',
                color:
                  message.toLowerCase().includes('saved') ||
                  message.toLowerCase().includes('uploaded') ||
                  message.toLowerCase().includes('removed')
                    ? '#4ade80'
                    : '#f87171',
                fontSize: 13,
              }}
            >
              {message}
            </div>
          )}
        </section>

        <section className="sv-card">
          <h2
            style={{
              margin: 0,
              fontSize: 20,
            }}
          >
            Session
          </h2>

          <p
            style={{
              margin: '7px 0 18px',
              opacity: 0.65,
              fontSize: 13,
              lineHeight: 1.5,
            }}
          >
            Sign out of this StageVotes account on the current device.
          </p>

          <button
            type="button"
            className="secondary"
            onClick={logout}
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 8,
              color: '#f87171',
            }}
          >
            <LogOut size={16} />
            Log Out
          </button>
        </section>
      </aside>
    </div>
  </SVShell>
  );
}
