// Sign-in settings: only invited people (Tino and Jani), and emails with a 6-digit code as well as a link.
// On an iPhone the link opens Safari, not the home-screen app, so the code is typed in the app instead.
const { api } = require('./sb.js');
const box = 'font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#2F2A27;background:#FBF4EA;border-radius:16px';
const logo = '<p style="font-family:Georgia,serif;font-size:26px;letter-spacing:4px;color:#B04F35;margin:0 0 16px">BETHAL</p>';
const magic = `<div style="${box}">${logo}
<p>Your sign-in code:</p>
<p style="font-size:34px;font-weight:bold;letter-spacing:8px;margin:8px 0 18px">{{ .Token }}</p>
<p>Type this code in BETHAL. <b>On an iPhone</b>, open BETHAL from its home-screen icon and type the code there.</p>
<p>Or tap this link on the phone or computer where you want to be signed in:<br><a href="{{ .ConfirmationURL }}" style="color:#B04F35">Sign in to BETHAL</a></p>
<p style="font-size:12px;color:#756A62">If you did not ask for this, you can ignore this email.</p></div>`;
const invite = `<div style="${box}">${logo}
<p>You're invited to BETHAL, the house app for Tino and Jani.</p>
<p><a href="{{ .ConfirmationURL }}" style="color:#B04F35;font-weight:bold">Accept the invitation</a></p>
<p>After this, you sign in with your email address: BETHAL sends you a 6-digit code to type in the app.</p></div>`;
(async () => {
  const want = {
    site_url: 'https://tinovil.github.io/bethal/',
    uri_allow_list: 'https://tinovil.github.io/bethal/**,http://localhost:8765/**',
    disable_signup: true,
    mailer_otp_length: 6,
  };
  // Email templates (code + link) need a custom SMTP sender on the free plan. With `node tools/auth-setup.js templates`
  // they are set too, once SMTP is configured in the Supabase dashboard (Authentication > Emails > SMTP).
  if (process.argv[2] === 'templates') Object.assign(want, {
    mailer_subjects_magic_link: 'Your BETHAL sign-in',
    mailer_templates_magic_link_content: magic,
    mailer_subjects_invite: "You're invited to BETHAL",
    mailer_templates_invite_content: invite,
  });
  await api('PATCH', '/config/auth', want);
  const got = await api('GET', '/config/auth');
  let ok = true;
  for (const k of Object.keys(want)) {
    const same = got[k] === want[k];
    if (!same) ok = false;
    console.log((same ? 'PASS ' : 'FAIL ') + k + (same ? '' : ' -> ' + JSON.stringify(got[k]).slice(0, 80)));
  }
  console.log(ok ? 'auth settings OK' : 'auth settings differ');
  if (!ok) process.exit(1);
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
