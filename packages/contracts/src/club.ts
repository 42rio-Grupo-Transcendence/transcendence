export type ClubPrivacy = 'PUBLIC' | 'PRIVATE' | 'INVITE_ONLY';

export type ClubCard = {
  id: string;
  name: string;
  slug: string;
  description: string;
  language: string;
  privacy: ClubPrivacy;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

export type Club = ClubCard & {
  rules: string | null;
};

export type CreateClubData = {
  name: string;
  description: string;
  language: string;
  rules: string;
  privacy?: ClubPrivacy;
};

export type UpdateClubData = {
  name?: string;
  description?: string;
  language?: string;
  rules?: string;
  privacy?: ClubPrivacy;
};
