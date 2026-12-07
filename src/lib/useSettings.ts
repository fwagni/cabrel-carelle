import { useEffect, useState } from 'react';
import { getSettings } from './api';
import { applyTheme } from './theme';
import type { Settings } from './types';

/** Charge les paramètres du mariage et applique le thème de couleurs. */
export function useSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const reload = async () => {
    const data = await getSettings().catch(() => null);
    if (data) {
      setSettings(data);
      applyTheme(data.theme);
    }
  };
  useEffect(() => {
    reload();
  }, []);
  return { settings, reload };
}
