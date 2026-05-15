import { useState, useEffect } from 'react';

export function useDb() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    const res = await fetch('/api/db');
    const json = await res.json();
    setData(json);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const updateKey = async (key: string, newValue: any) => {
    const res = await fetch(`/api/db/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newValue)
    });
    if (res.ok) {
      await refresh();
    }
  };

  return { data, updateKey, refresh, loading };
}
