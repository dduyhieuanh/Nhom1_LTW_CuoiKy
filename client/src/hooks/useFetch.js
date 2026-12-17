import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { extractErrorMessage } from '../utils/formatters';

const useFetch = (url, { params = null, enabled = true } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled && url));
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const paramsKey = JSON.stringify(params || {});

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !url) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const parsedParams = JSON.parse(paramsKey);
        const response = await api.get(url, {
          params: parsedParams,
          signal: controller.signal,
        });
        setData(response.data);
      } catch (err) {
        if (err.code !== 'ERR_CANCELED' && err.name !== 'CanceledError') {
          setError(extractErrorMessage(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => controller.abort();
  }, [url, paramsKey, enabled, reloadTick]);

  return { data, loading, error, refetch };
};

export default useFetch;
