import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import EndpointForm from '../components/EndpointForm';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { endpointService, extractErrorMessage } from '../services/api';

export default function EditEndpointPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [endpoint, setEndpoint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    endpointService
      .get(id)
      .then(setEndpoint)
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load endpoint')))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleUpdate(payload) {
    setBusy(true);
    setError('');
    try {
      const ep = await endpointService.update(id, payload);
      navigate(`/endpoints/${ep._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update endpoint'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingSpinner message="Loading endpoint…" />;
  if (!endpoint) return <ErrorMessage message={error || 'Endpoint not found'} onRetry={() => navigate('/endpoints')} />;

  return (
    <div>
      <div className="mb-6 text-center">
        <h2 className="text-xl font-bold">Edit Endpoint</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Update “{endpoint.name}”.</p>
      </div>
      <EndpointForm initial={endpoint} submitLabel="Save changes" onSubmit={handleUpdate} busy={busy} error={error} />
    </div>
  );
}
