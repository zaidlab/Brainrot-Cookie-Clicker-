import {useEffect, useState} from 'react';
import {
  getPrivacyState,
  subscribePrivacyState,
  type PrivacyConsentState,
} from '../../services/privacyService';

export function usePrivacyState(): PrivacyConsentState {
  const [state, setState] = useState<PrivacyConsentState>(() =>
    getPrivacyState(),
  );

  useEffect(() => {
    setState(getPrivacyState());
    return subscribePrivacyState(setState);
  }, []);

  return state;
}
