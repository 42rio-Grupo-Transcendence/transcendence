import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_SOCIAL_STATE,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  type SocialState,
} from '@/lib/social-data';

interface SocialContextValue extends SocialState {
  acceptRequest: (id: string) => void;
  declineRequest: (id: string) => void;
  unfriend: (id: string) => void;
}

const SocialContext = createContext<SocialContextValue | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SocialState>(INITIAL_SOCIAL_STATE);
  const value = useMemo<SocialContextValue>(
    () => ({
      ...state,
      acceptRequest: (id) =>
        setState((current) => acceptFriendRequest(current, id)),
      declineRequest: (id) =>
        setState((current) => declineFriendRequest(current, id)),
      unfriend: (id) => setState((current) => removeFriend(current, id)),
    }),
    [state],
  );

  return (
    <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
  );
}

export function useSocial() {
  const value = useContext(SocialContext);
  if (!value) throw new Error('useSocial must be used within SocialProvider');
  return value;
}
