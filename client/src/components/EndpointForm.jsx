import { useState } from 'react';
import { Link } from 'react-router-dom';
import ErrorMessage from './ErrorMessage';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export default function EndpointForm({ initial = null, submitLabel, onSubmit, busy = false, error = '' }) {
  const [name, setName] = useState(initial?.name || '');
  const [url, setUrl] = useState(initial?.url || '');
  const [method, setMethod] = useState(initial?.method || 'GET');
  const [description, setDescription] = useState(initial?.description || '');
  const [expectedStatusCode, setExpectedStatusCode] = useState(initial?.expectedStatusCode ?? '');
  const [allowWriteMethod, setAllowWriteMethod] = useState(initial?.allowWriteMethod || false);

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      name: name.trim(),
      url: url.trim(),
      method,
      description: description.trim(),
      expectedStatusCode: expectedStatusCode === '' ? null : Number(expectedStatusCode),
      allowWriteMethod,
    });
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900';

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <ErrorMessage message={error} />
      <div className="space-y-5">
        <div>
          <label htmlFor="endpoint-name" className="mb-1 block text-sm font-medium">Name</label>
          <input id="endpoint-name" required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Production health API" />
        </div>
        <div>
          <label htmlFor="endpoint-url" className="mb-1 block text-sm font-medium">URL</label>
          <input id="endpoint-url" type="url" required maxLength={2048} value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} placeholder="https://api.example.com/health" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="endpoint-method" className="mb-1 block text-sm font-medium">Method</label>
            <select id="endpoint-method" value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
              {METHODS.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="endpoint-status" className="mb-1 block text-sm font-medium">Expected status</label>
            <input id="endpoint-status" type="number" min="100" max="599" value={expectedStatusCode} onChange={(e) => setExpectedStatusCode(e.target.value)} className={inputClass} placeholder="Blank = any 2xx" />
          </div>
        </div>
        <div>
          <label htmlFor="endpoint-description" className="mb-1 block text-sm font-medium">Description</label>
          <textarea id="endpoint-description" rows="3" maxLength={1000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} placeholder="Optional notes about this endpoint" />
        </div>
        {['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && (
          <label className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <input type="checkbox" checked={allowWriteMethod} onChange={(e) => setAllowWriteMethod(e.target.checked)} className="mt-0.5" />
            <span>
              <strong>Allow real write-method checks.</strong>
              <span className="mt-0.5 block">By default, write methods are checked with a safe GET probe. Enable this only if the target should receive real requests.</span>
            </span>
          </label>
        )}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Link to="/endpoints" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Cancel</Link>
        <button type="submit" disabled={busy} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
