import { useState } from 'react';
import { authMessage, useSession } from './session.jsx';
import { Btn, Field } from './kit.jsx';
import { Icon } from './icons.jsx';

function Password({ id, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <span className="ainput-wrap">
      <input id={id} className="ainput" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete} required minLength={6} />
      <button type="button" className="ainput-wrap__btn" onClick={() => setShow((v) => !v)} aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
        <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </span>
  );
}

export default function Login() {
  const unconfigured = false;
  const s = useSession();
  const setup = !unconfigured && s.setupDone === false;
  const [mode, setMode] = useState('in'); // in | reset
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setInfo('');
    if (setup) {
      if (name.trim().length < 2) return setError('Indiquez votre nom.');
      if (password.length < 8) return setError('Choisissez un mot de passe d’au moins 8 caractères.');
      if (password !== confirm) return setError('Les deux mots de passe ne sont pas identiques.');
    }
    setBusy(true);
    try {
      if (setup) await s.setupFirstAdmin({ name, email, password });
      else if (mode === 'reset') { await s.resetPassword(email); setInfo('Si ce compte existe, un lien de réinitialisation vient d’être envoyé par e-mail.'); }
      else await s.signIn(email, password);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const noAccess = !unconfigured && !busy && s.user && !s.staff;

  return (
    <div className="alogin">
      <aside className="alogin__wall" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}img/logo-gold.webp`} alt="" width="720" height="580" />
        <p>Espace de gestion</p>
      </aside>
      <main className="alogin__panel">
        <img className="alogin__logo" src={`${import.meta.env.BASE_URL}img/logo.webp`} alt="Rzm Beauty Makeup" width="720" height="581" />
        {unconfigured ? (
          <div className="alogin__card">
            <h1 className="alogin__title">Panel non relié</h1>
            <p className="alogin__lead">La clé Firebase du site manque encore (fichier <code>src/firebase-config.js</code>). Une fois ajoutée, cette page affiche la connexion.</p>
          </div>
        ) : noAccess && s.staffError ? (
          <div className="alogin__card">
            <h1 className="alogin__title">Vérification impossible</h1>
            <p className="alogin__lead">Connecté en tant que <b>{s.user.email}</b>, mais la base n’a pas répondu. Vérifiez la connexion puis réessayez.<small className="alogin__code"> Code : {s.staffError}</small></p>
            <Btn icon="check" onClick={s.retry}>Réessayer</Btn>
            <Btn variant="line" icon="logout" onClick={s.logout}>Se déconnecter</Btn>
          </div>
        ) : noAccess ? (
          <div className="alogin__card">
            <h1 className="alogin__title">Accès retiré</h1>
            <p className="alogin__lead">Le compte <b>{s.user.email}</b> ne fait pas partie de l’équipe. Demandez à un administrateur de vous ajouter dans l’équipe.</p>
            <Btn variant="line" icon="logout" onClick={s.logout}>Se déconnecter</Btn>
          </div>
        ) : (
          <form className="alogin__card" onSubmit={submit} noValidate>
            <h1 className="alogin__title">{setup ? 'Créer le compte administrateur' : mode === 'reset' ? 'Mot de passe oublié' : 'Connexion'}</h1>
            <p className="alogin__lead">
              {setup ? 'Premier lancement : ce compte aura tous les droits. Vous ajouterez ensuite vos employés depuis la page Équipe.'
                : mode === 'reset' ? 'Saisissez l’e-mail du compte : vous recevrez un lien pour choisir un nouveau mot de passe.'
                  : 'Accès réservé à l’équipe Rzm Beauty.'}
            </p>
            {setup && (
              <Field label="Votre nom">{(id) => <input id={id} className="ainput" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />}</Field>
            )}
            <Field label="E-mail">{(id) => <input id={id} className="ainput" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete={setup ? 'email' : 'username'} required />}</Field>
            {mode !== 'reset' && (
              <Field label="Mot de passe" hint={setup ? '8 caractères minimum. Notez-le en lieu sûr.' : undefined}>
                {(id) => <Password id={id} value={password} onChange={setPassword} autoComplete={setup ? 'new-password' : 'current-password'} />}
              </Field>
            )}
            {setup && (
              <Field label="Confirmer le mot de passe">{(id) => <Password id={id} value={confirm} onChange={setConfirm} autoComplete="new-password" />}</Field>
            )}
            {error && <p className="alogin__error" role="alert"><Icon name="alert" size={17} /> {error}</p>}
            {info && <p className="alogin__info" role="status"><Icon name="check" size={17} /> {info}</p>}
            <Btn type="submit" size="lg" busy={busy} className="alogin__submit">
              {setup ? 'Créer le compte et entrer' : mode === 'reset' ? 'Envoyer le lien' : 'Se connecter'}
            </Btn>
            {!setup && (
              <button type="button" className="alogin__switch" onClick={() => { setMode(mode === 'reset' ? 'in' : 'reset'); setError(''); setInfo(''); }}>
                {mode === 'reset' ? 'Retour à la connexion' : 'Mot de passe oublié ?'}
              </button>
            )}
          </form>
        )}
      </main>
    </div>
  );
}
