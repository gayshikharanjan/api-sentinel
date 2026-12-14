import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EndpointForm from '../components/EndpointForm';
import { endpointService, extractErrorMessage } from '../services/api';

export default function AddEndpointPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleCreate(payload) {
    setBusy(true);
    setError('');
    try {
      const endpoint = await endpointService.create(payload);
      navigate(`/endpoints/${endpoint._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create endpoint'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-xl font-bold">Add Endpoint</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Configure a service to monitor.</p>
      </div>
      <EndpointForm submitLabel="Create endpoint" onSubmit={handleCreate} busy={busy} error={error} />
    </div>
  );
}
