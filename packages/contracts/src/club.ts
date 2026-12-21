export type ClubPrivacy = 'PUBLIC' | 'PRIVATE' | 'INVITE_ONLY';

export type Club = {
  id: string;
  name: string;
  slug: string;
  description: string;
  language: string;
  rules: string;
  privacy: ClubPrivacy;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateClubData = {
  name: string;
  description: string;
  language: string;
  rules: string;
  privacy?: ClubPrivacy;
};