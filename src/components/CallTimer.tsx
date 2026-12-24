import React, { useEffect, useState } from 'react';

export const CallTimer: React.FC<{ startedAt: number }> = ({ startedAt }) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const elapsed = Math.max(0, Math.floor((nowMs - startedAt) / 1000));
  const pad = (n: number) => n.toString().padStart(2, '0');
  return (
    <>
      {pad(Math.floor(elapsed / 60))}:{pad(elapsed % 60)}
    </>
  );
};
