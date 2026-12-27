import React, { useState } from 'react';
import { useStudio, Field } from './Studio.jsx';
import { projects, careers, workshops } from './library.js';
import { decryptBackup, encryptBackup, replaceNotebook } from './store.js';
import {
  saveProfile,
  snapshotCurrentProfile,
} from '../storage/profileStore.js';

export function Portfolio() {
  const { book, save, today } = useStudio();
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [present, setPresent] = useState(false);
  const works = [
    ...projects.map(([name, skill, ...steps]) => [
      'done/' + name,
      name,
      [...steps.map((s, i) => book['work/' + name + i]), book['show/' + name]],
    ]),
    ...careers.map(({ title }) => [
      'tried/' + title,
      title,
      [book['answer/' + title], book['reflect/' + title]],
    ]),
    ...workshops.map(([title]) => [
      'learn/' + title,
      title,
      [book['lab/' + title]],
    ]),
    ...Object.keys(book)
      .filter((k) => k.startsWith('piece/'))
      .map((k) => [k, book['title/' + k], [book['caption/' + k]]]),
  ]
    .filter(([key]) => book[key])
    .sort(([a], [b]) => book[b].localeCompare(book[a]));
  async function add(e) {
    e.preventDefault();
    const form = e.currentTarget,
      file = form.elements.art.files[0];
    if (!title.trim()) return;
    const id = 'piece/' + crypto.randomUUID();
    const patch = { [id]: today, ['title/' + id]: title.trim() };
    if (file) {
      if (
        file.size > 3000000 ||
        !['image/png', 'image/jpeg', 'application/pdf', 'text/plain'].includes(
          file.type,
        )
      ) {
        setError('Choose a PNG, JPEG, PDF or text file up to 3 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => setError('Could not read the file.');
      reader.onload = () => save({ ...patch, ['file/' + id]: reader.result });
      reader.readAsDataURL(file);
    } else save(patch);
    setTitle('');
    form.reset();
    setError('');
  }
  return (
    <div className="card">
      <h2>My portfolio · {works.length}</h2>
      <button className="btn secondary" onClick={() => setPresent(!present)}>
        {present ? 'Finish presentation' : 'Present my work'}
      </button>
      {!present && (
        <form onSubmit={add}>
          <label>
            Achievement, drawing or certificate
            <input
              required
              type="text"
              maxLength="140"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Optional attachment · PNG, JPEG, PDF or text up to 3 MB
            <input name="art" type="file" accept=".png,.jpg,.jpeg,.pdf,.txt" />
          </label>
          <button className="btn primary">Add work</button>
          <p role="alert">{error}</p>
        </form>
      )}
      {!works.length && (
        <p>
          Save a career experiment, complete a workshop or publish a project to
          start your collection.
        </p>
      )}
      <div className={present ? 'stack' : 'tiles'}>
        {works.map(([key, name, notes]) => {
          const file = book['file/' + key];
          return (
            <article className="box" key={key}>
              <small>{book[key]}</small>
              <h3>{name}</h3>
              {/^data:image\/(png|jpeg);base64,/.test(file) && (
                <img src={file} alt={name} />
              )}
              {/^data:(image\/(png|jpeg)|application\/pdf|text\/plain);base64,/.test(
                file,
              ) && (
                <a
                  href={file}
                  download={
                    name +
                    '.' +
                    {
                      'application/pdf': 'pdf',
                      'image/png': 'png',
                      'image/jpeg': 'jpg',
                      'text/plain': 'txt',
                    }[file.split(';')[0].slice(5)]
                  }
                >
                  Download attachment
                </a>
              )}
              {notes.filter(Boolean).map((text, i) => (
                <p key={i}>{text}</p>
              ))}
              {!present && key.startsWith('piece/') && (
                <>
                  <Field id={'caption/' + key} label="What I learned" />
                  <button
                    className="link-btn"
                    onClick={() => {
                      if (confirm('Delete this work and attachment?'))
                        save({
                          [key]: '',
                          ['title/' + key]: '',
                          ['caption/' + key]: '',
                          ['file/' + key]: '',
                        });
                    }}
                  >
                    Delete work
                  </button>
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
export function Backup() {
  const { profile, book, today } = useStudio();
  const [password, setPassword] = useState(''),
    [status, message] = useState(''),
    [busy, setBusy] = useState(false);
  async function run(file) {
    setBusy(true);
    message('');
    try {
      if (file) {
        const restored = await decryptBackup(
          password,
          await file.arrayBuffer(),
        );
        if (
          !confirm(
            'Replace all learning progress, journal and portfolio on this browser with this archive?',
          )
        )
          return;
        snapshotCurrentProfile();
        if (!saveProfile(restored.profile).ok) {
          message('No room for restored progress.');
          return;
        }
        try {
          await replaceNotebook(restored.book);
        } catch (e) {
          saveProfile(profile);
          throw e;
        }
        location.reload();
      } else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(
          await encryptBackup(password, profile, book),
        );
        link.download = 'Mira-' + today + '.mira';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        message('Encrypted archive prepared. Keep the passphrase separately.');
      }
      setPassword('');
    } catch {
      message(
        'Could not complete the backup operation. Check the file, passphrase and available storage.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="card">
      <summary>Encrypted full backup and recovery</summary>
      <p>
        Includes practice, journal, roadmap and portfolio. Excludes AI settings
        and keys. Progress JSON and QR transfers cover tutoring only. A lost
        passphrase cannot be recovered.
      </p>
      <label>
        Passphrase · at least 12 characters
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button
        className="btn primary"
        disabled={busy || password.length < 12}
        onClick={() => run()}
      >
        Download encrypted backup
      </button>
      <label>
        Restore a .mira file
        <input
          type="file"
          accept=".mira"
          disabled={busy || password.length < 12}
          onChange={(e) => {
            const file = e.target.files[0];
            e.target.value = '';
            if (file) run(file);
          }}
        />
      </label>
      <p role="status">{busy ? 'Working…' : status}</p>
    </details>
  );
}
