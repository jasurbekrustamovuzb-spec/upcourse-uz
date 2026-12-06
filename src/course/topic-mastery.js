import { useCallback, useEffect, useRef, useState } from 'react';

/* Mavzu holati: 1 = ko‘rilgan, 2 = o‘zlashtirilgan. Shu qurilmada (brauzerda) saqlanadi. */
const storageKey = (userId) => `upcourse:mavzu-holat:${userId || 'mehmon'}`;

function read(userId) {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey(userId)) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function write(userId, value) {
  try { window.localStorage.setItem(storageKey(userId), JSON.stringify(value)); } catch { /* xotira to‘la yoki yopiq */ }
}

export function useTopicMastery(userId) {
  const [map, setMap] = useState(() => read(userId));
  const ref = useRef(map);

  useEffect(() => {
    const next = read(userId);
    ref.current = next;
    setMap(next);
  }, [userId]);

  const commit = useCallback((next) => {
    ref.current = next;
    setMap(next);
    write(userId, next);
  }, [userId]);

  const markSeen = useCallback((id) => {
    if (!id || ref.current[id]) return;
    commit({ ...ref.current, [id]: 1 });
  }, [commit]);

  const toggleDone = useCallback((id) => {
    if (!id) return;
    commit({ ...ref.current, [id]: ref.current[id] === 2 ? 1 : 2 });
  }, [commit]);

  const setMastery = useCallback((id, value) => {
    if (!id) return;
    commit({ ...ref.current, [id]: value });
  }, [commit]);

  return { map, markSeen, toggleDone, setMastery };
}
