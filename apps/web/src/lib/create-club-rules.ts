import { z } from 'zod';
import { getMediaDetail } from '@/lib/media-data';
import type { ClubDetail } from '@/lib/club-data';
import { CLUB_ART, type MyClub, type MyClubsState } from '@/lib/my-clubs';

export const REFERENCE_MEDIA = [
  'duna',
  'neuromancer',
  'a-chegada',
  'planetes',
].map(getMediaDetail);
export function referenceMedia(id: unknown) {
  return REFERENCE_MEDIA.find((media) => media.id === id);
}
export const createClubSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome do clube.')
    .max(100, 'Use até 100 caracteres.'),
  description: z
    .string()
    .trim()
    .min(1, 'Informe a descrição do clube.')
    .max(2000, 'Use até 2.000 caracteres.'),
  language: z.enum(['Português', 'Inglês', 'Espanhol', 'Multilíngue']),
  privacy: z.enum(['public', 'private', 'invite']),
  rules: z.string().trim().max(2000, 'Use até 2.000 caracteres.'),
  mediaId: z
    .string()
    .refine(
      (id) => id === '' || !!referenceMedia(id),
      'Selecione uma obra do catálogo.',
    ),
});
export type CreateClubInput = z.infer<typeof createClubSchema>;
export function addCreatedClub(
  state: MyClubsState,
  input: CreateClubInput,
  id: string,
): MyClubsState {
  // Validate at the state boundary as well as in the form. No server or persistence in this demo.
  const data = createClubSchema.parse(input);
  const media = referenceMedia(data.mediaId);
  const detail: ClubDetail = {
    id,
    name: data.name,
    description: data.description,
    language: data.language,
    privacy: data.privacy,
    members: 1,
    image: CLUB_ART.desert,
    cycle: null,
    rules: ['Chat geral sem spoilers', ...(data.rules ? [data.rules] : [])],
  };
  const club: MyClub = {
    id,
    name: data.name,
    image: detail.image,
    subtitle: 'Dono · Sem ciclo ativo',
    badge: 'Dono',
    view: 'moderator',
    detail,
    ...(media ? { referenceMediaId: media.id } : {}),
  };
  return { ...state, clubs: [...state.clubs, club] };
}
