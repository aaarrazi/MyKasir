import { useEffect, useRef, useState } from 'react';
import { googleEnabled, renderGoogleButton } from '../lib/google';

/**
 * Tombol resmi Google. `onCredential` menerima ID token (JWT) dari Google.
 * text: 'signin_with' | 'signup_with' | 'continue_with'
 */
export default function GoogleButton({ onCredential, text = 'signin_with' }) {
  const ref = useRef(null);
  const callbackRef = useRef(onCredential);
  const [failed, setFailed] = useState('');

  callbackRef.current = onCredential;

  useEffect(() => {
    if (!googleEnabled || !ref.current) return;
    renderGoogleButton(ref.current, {
      text,
      onCredential: (credential) => callbackRef.current(credential),
    }).catch((err) => setFailed(err.message));
  }, [text]);

  if (!googleEnabled) return null;

  return (
    <div className="w-full">
      <div ref={ref} className="w-full flex justify-center min-h-[44px]" />
      {failed && <p className="text-xs text-rose-600 text-center mt-1.5">{failed}</p>}
    </div>
  );
}
