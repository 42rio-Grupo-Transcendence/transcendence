import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_MY_CLUBS,
  acceptClubInvite,
  declineClubInvite,
  type MyClubsState,
} from '@/lib/my-clubs';
import {
  addCreatedClub,
  createClubSchema,
  type CreateClubInput,
} from '@/lib/create-club-rules';

interface MyClubsContextValue extends MyClubsState {
  acceptInvite: (id: string) => void;
  declineInvite: (id: string) => void;
  createClub: (input: CreateClubInput) => string;
}
const MyClubsContext = createContext<MyClubsContextValue | null>(null);

export function MyClubsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(INITIAL_MY_CLUBS);
  const value = useMemo<MyClubsContextValue>(
    () => ({
      ...state,
      acceptInvite: (id) =>
        setState((current) => acceptClubInvite(current, id)),
      declineInvite: (id) =>
        setState((current) => declineClubInvite(current, id)),
      createClub: (input) => {
        const data = createClubSchema.parse(input);
        const id = `novo-${crypto.randomUUID()}`;
        setState((current) => addCreatedClub(current, data, id));
        return id;
      },
    }),
    [state],
  );
  return (
    <MyClubsContext.Provider value={value}>{children}</MyClubsContext.Provider>
  );
}

export function useMyClubs() {
  const value = useContext(MyClubsContext);
  if (!value) throw new Error('useMyClubs must be used within MyClubsProvider');
  return value;
}
