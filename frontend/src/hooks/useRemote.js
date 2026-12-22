import { useEffect, useState } from 'react';

// The loader is memoized by callers. Obsolete responses cannot replace newer data.
export function useRemote(loader) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => loader({ signal: controller.signal })).then(data => {
      if (!controller.signal.aborted) setResult({ loader, revision, data, error: null });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ loader, revision, data: null, error });
    });
    return () => controller.abort();
  }, [loader, revision]);
  const current = result?.loader === loader && result.revision === revision ? result : null;
  return { data: current?.data, error: current?.error, loading: !current, reload: () => setRevision(n => n + 1) };
}