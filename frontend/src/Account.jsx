import { useEffect, useState } from 'react';
import Landing from './Landing.jsx';
import Tracker from './App.jsx';

async function request(route, method = 'GET', data) {
  const response = await fetch('/api/' + route, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-SkillSync': '1' },
    body: JSON.stringify(data),
  });
  if (response.status === 204) return null;
  if (route === 'session' && response.status === 401) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw Error(result?.error || 'Account service unavailable.');
  return result;
}

export default function Account() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('skillsync.theme') === 'dark'; }
    catch { return false; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try { localStorage.setItem('skillsync.theme', document.documentElement.dataset.theme); }
    catch { /* Keep the theme for this visit. */ }
  }, [dark]);
  const [guest, setGuest] = useState(false);
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('');
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    request('session').then(profile => {
      if (active) setUser(profile);
    }).catch(() => {
      if (active) setError('Account service offline. Guest mode is available.');
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; };
  }, []);

  async function authenticate(event) {
    event.preventDefault();
    const data = user ? undefined : Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      setUser(await request(user ? 'logout' : mode, 'POST', data));
      setGuest(false);
      setMode('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (busy && !user && !mode) return <main>Loading SkillSync…</main>;
  if (!user && !guest && !mode) return <Landing open={setMode} guest={() => setGuest(true)}
    error={error} dark={dark} toggle={() => setDark(!dark)} />;
  const register = mode === 'register';
  const controls = (
    <div className="account">
      <button className="edit" aria-pressed={dark} onClick={() => setDark(!dark)}>Dark mode {dark ? 'on' : 'off'}</button>
      {user ? <>
        <small>{user.email}</small>
        <button disabled={busy || saving} onClick={authenticate}>Sign out</button>
      </> : <>
        <button className="edit" onClick={() => setGuest(false)}>Home</button>
        <button onClick={() => setMode('login')}>Sign in</button>
        <button className="edit" onClick={() => setMode('register')}>Create account</button>
      </>}
      {error && !mode && <p role="alert">{error}</p>}
    </div>
  );
  return <>
    {mode && (
      <main className="auth">
        <section>
          <h1>{register ? 'Create account' : 'Sign in'}</h1>
          <p>Save your SkillSync progress to your account.</p>
          <form onSubmit={authenticate}>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Password (12–256 characters)
              <input name="password" type="password" required minLength={12} maxLength={256}
                autoComplete={register ? 'new-password' : 'current-password'} />
            </label>
            {error && <p role="alert">{error}</p>}
            <button disabled={busy}>{register ? 'Create account' : 'Sign in'}</button>
            <button type="button" disabled={busy} className="edit" onClick={() => {
              setMode(register ? 'login' : 'register');
              setError('');
            }}>{register ? 'Already registered? Sign in' : 'Create account'}</button>
            <button type="button" disabled={busy} className="remove"
              onClick={() => { setGuest(true); setMode(''); setError(''); }}>Continue as guest</button>
          </form>
        </section>
      </main>
    )}
    <div hidden={!!mode}>
      <Tracker key={user?.email ?? 'guest'} user={user} controls={controls}
        setSaving={setSaving} request={request} />
    </div>
  </>;
}
