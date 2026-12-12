import { useState } from 'react';
import { millis, useCollection } from './data.js';
import { authMessage, useSession } from './session.jsx';
import { Btn, ConfirmBtn, Empty, Field, fmtDate, PageHead, Sheet, useToast } from './kit.jsx';
import { Icon } from './icons.jsx';
import { SkeletonRows } from './Dashboard.jsx';

const ROLES = {
  admin: { label: 'Administrateur', text: 'Tout le panel : produits, stock, commandes, catégories, marques, livraison et équipe.' },
  employe: { label: 'Employé', text: 'Produits, stock, marques et commandes. Pas d’accès aux catégories, tarifs de livraison ni à l’équipe.' },
};

export default function Team() {
  const { items, loading } = useCollection('staff');
  const { staff: me, removeStaff, setRole } = useSession();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const people = items.map((p) => ({ ...p, ms: millis(p.createdAt) })).sort((a, b) => (a.role === b.role ? a.ms - b.ms : a.role === 'admin' ? -1 : 1));
  const admins = people.filter((p) => p.role === 'admin').length;

  const changeRole = async (p, role) => {
    if (p.role === role) return;
    if (p.role === 'admin' && admins <= 1) { toast('Gardez au moins un administrateur.', 'error'); return; }
    try { await setRole(p.id, role); toast(`${p.name} est maintenant ${ROLES[role].label.toLowerCase()}.`); } catch (e) { toast(authMessage(e), 'error'); }
  };
  const remove = async (p) => {
    try { await removeStaff(p.id); toast(`${p.name} n’a plus accès au panel.`); } catch (e) { toast(authMessage(e), 'error'); }
  };

  return (
    <div className="apage">
      <PageHead title="Équipe" sub="Les personnes qui peuvent se connecter au panel. Pas de confirmation par e-mail : le compte marche tout de suite.">
        <Btn icon="plus" onClick={() => setAdding(true)}>Ajouter une personne</Btn>
      </PageHead>
      {loading ? <SkeletonRows n={3} /> : people.length === 0 ? (
        <Empty icon="users" title="Personne dans l’équipe">Ajoutez un administrateur ou un employé.</Empty>
      ) : (
        <ul className="ateam">
          {people.map((p) => {
            const self = p.id === me?.uid;
            return (
              <li key={p.id} className="ateam__row">
                <span className="ateam__avatar" aria-hidden="true">{(p.name || p.email || '?').slice(0, 1).toUpperCase()}</span>
                <span className="ateam__who">
                  <b>{p.name}{self && <span className="ateam__you">vous</span>}</b>
                  <small>{p.email} · depuis le {fmtDate(p.ms, false)}</small>
                </span>
                <span className="aseg aseg--sm" role="radiogroup" aria-label={`Rôle de ${p.name}`}>
                  {Object.entries(ROLES).map(([k, r]) => (
                    <button key={k} type="button" role="radio" aria-checked={p.role === k} className={`aseg__btn${p.role === k ? ' is-on' : ''}`}
                      disabled={self} onClick={() => changeRole(p, k)} title={self ? 'Vous ne pouvez pas changer votre propre rôle' : r.text}>
                      {r.label}
                    </button>
                  ))}
                </span>
                {!self && <ConfirmBtn size="sm" onConfirm={() => remove(p)} confirmLabel="Retirer l’accès ?">Retirer</ConfirmBtn>}
              </li>
            );
          })}
        </ul>
      )}
      <dl className="aroles">
        {Object.values(ROLES).map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.text}</dd></div>)}
      </dl>
      {adding && <AddSheet onClose={() => setAdding(false)} />}
    </div>
  );
}

function AddSheet({ onClose }) {
  const { addStaff } = useSession();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'employe' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => { setF((v) => ({ ...v, [k]: e.target.value })); setError(''); };

  const submit = async (e) => {
    e?.preventDefault();
    if (f.name.trim().length < 2) return setError('Indiquez le nom de la personne.');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Indiquez une adresse e-mail valide.');
    if (f.password.length < 8) return setError('Mot de passe : 8 caractères minimum.');
    setBusy(true);
    try {
      await addStaff(f);
      toast(`${f.name.trim()} peut se connecter avec ${f.email.trim()}.`);
      onClose();
    } catch (err) {
      setError(String(err?.code).includes('wrong-password') || String(err?.code).includes('invalid-credential')
        ? 'Ce compte existe déjà avec un autre mot de passe. Utilisez son mot de passe actuel pour lui redonner l’accès.'
        : authMessage(err));
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} locked={busy} title="Ajouter une personne" sub="Transmettez-lui son e-mail et son mot de passe : elle pourra le changer avec « Mot de passe oublié ».">
      <form className="aform" onSubmit={submit} noValidate>
        <section className="aform__block">
          <Field label="Nom">{(id) => <input id={id} className="ainput" value={f.name} onChange={set('name')} autoComplete="off" />}</Field>
          <Field label="E-mail de connexion">{(id) => <input id={id} className="ainput" type="email" inputMode="email" value={f.email} onChange={set('email')} autoComplete="off" />}</Field>
          <Field label="Mot de passe" hint="8 caractères minimum.">
            {(id) => (
              <span className="ainput-wrap">
                <input id={id} className="ainput" type={show ? 'text' : 'password'} value={f.password} onChange={set('password')} autoComplete="new-password" />
                <button type="button" className="ainput-wrap__btn" onClick={() => setShow((v) => !v)} aria-label={show ? 'Masquer' : 'Afficher'}><Icon name={show ? 'eyeOff' : 'eye'} size={18} /></button>
              </span>
            )}
          </Field>
          <fieldset className="arole-pick">
            <legend className="afield__label">Rôle</legend>
            {Object.entries(ROLES).map(([k, r]) => (
              <label key={k} className={`arole-pick__opt${f.role === k ? ' is-on' : ''}`}>
                <input type="radio" name="role" value={k} checked={f.role === k} onChange={set('role')} />
                <span><b>{r.label}</b><small>{r.text}</small></span>
              </label>
            ))}
          </fieldset>
          {error && <p className="afield__error" role="alert">{error}</p>}
        </section>
        <div className="aform__actions">
          <Btn variant="line" onClick={onClose} disabled={busy}>Annuler</Btn>
          <Btn type="submit" icon="check" busy={busy}>Créer le compte</Btn>
        </div>
      </form>
    </Sheet>
  );
}
