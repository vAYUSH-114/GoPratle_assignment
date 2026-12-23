import { useEffect, useState } from 'react';
import { formatDuration } from '../utils/formatters.js';

export const useMeetingDuration = (startedAt) => {
  const computeSeconds = () => {
    if (!startedAt) return 0;
    const startMs = new Date(startedAt).getTime();
    if (Number.isNaN(startMs)) return 0;
    return Math.max(0, Math.floor((Date.now() - startMs) / 1000));
  };

  const [elapsedSeconds, setElapsedSeconds] = useState(computeSeconds);

  useEffect(() => {
    setElapsedSeconds(computeSeconds());
    const interval = setInterval(() => {
      setElapsedSeconds(computeSeconds());
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt]);

  return {
    elapsedSeconds,
    formattedDuration: formatDuration(elapsedSeconds),
  };
};
