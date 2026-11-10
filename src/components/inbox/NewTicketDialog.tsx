import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import type { NewTicketInput } from '@/lib/types';

type Errors = Partial<Record<keyof NewTicketInput, string>>;

function validate(v: NewTicketInput): Errors {
  const x: Errors = {};
  if (v.name.length < 2) x.name = "Enter the customer's name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) x.email = 'Enter a valid email address, like name@company.com.';
  if (v.subject.length < 5) x.subject = 'Enter a subject of at least 5 characters.';
  if (v.message.length < 10) x.message = 'Describe the issue in at least 10 characters.';
  return x;
}

function Field({ name, label, value, error, onChange, multiline, type, autoComplete }: {
  name: keyof NewTicketInput; label: string; value: string; error?: string;
  onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  multiline?: boolean; type?: string; autoComplete?: string;
}) {
  const common = {
    id: `nt-${name}`, name, value, onChange,
    'aria-invalid': !!error, 'aria-describedby': error ? `nt-${name}-e` : undefined,
  };
  return (
    <div className="fld">
      <label htmlFor={`nt-${name}`}>{label}</label>
      {multiline ? <textarea rows={5} {...common} /> : <input type={type} autoComplete={autoComplete} {...common} />}
      {error && <span className="err" id={`nt-${name}-e`}>{error}</span>}
    </div>
  );
}

/** onCreate resolves to null on success or an error message. On failure the form keeps what was typed. */
export function NewTicketDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (v: NewTicketInput) => Promise<string | null> }) {
  const [form, setForm] = useState<NewTicketInput>({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const box = useRef<HTMLFormElement>(null);

  useEffect(() => { box.current?.querySelector('input')?.focus(); }, []);

  const set = (k: keyof NewTicketInput) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setServerError('');
    const v: NewTicketInput = { name: form.name.trim(), email: form.email.trim(), subject: form.subject.trim(), message: form.message.trim() };
    const x = validate(v);
    setErrors(x);
    const first = (Object.keys(x) as (keyof NewTicketInput)[])[0];
    if (first) {
      box.current?.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
      return;
    }
    setSubmitting(true);
    const err = await onCreate(v);
    if (err) {
      setServerError(err);
      setSubmitting(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    if (e.key === 'Tab' && box.current) {
      const els = Array.from(box.current.querySelectorAll<HTMLElement>('input,textarea,button'));
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="dlg" ref={box} role="dialog" aria-modal="true" aria-labelledby="nt-h" onKeyDown={onKeyDown} onSubmit={submit} noValidate>
        <h2 id="nt-h">New ticket</h2>
        <Field name="name" label="Customer name" value={form.name} error={errors.name} onChange={set('name')} autoComplete="off" />
        <Field name="email" label="Customer email" value={form.email} error={errors.email} onChange={set('email')} type="email" />
        <Field name="subject" label="Subject" value={form.subject} error={errors.subject} onChange={set('subject')} />
        <Field name="message" label="Initial message" value={form.message} error={errors.message} onChange={set('message')} multiline />
        {serverError && <div className="form-error" role="alert">{serverError}</div>}
        <div className="row2">
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn pri" disabled={submitting} aria-busy={submitting}>{submitting ? 'Creating…' : 'Create ticket'}</button>
        </div>
      </form>
    </div>
  );
}
