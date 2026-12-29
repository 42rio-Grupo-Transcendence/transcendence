import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ClubCard, Club, ClubMember } from '@commonroom/contracts';

import { PrismaService } from '../prisma/prisma.service';
import { CreateClubDto } from './dto/create-club.dto';
import { UpdateClubDto } from './dto/update-club.dto';
import { InviteClubDto } from './dto/invite-club.dto';
import { UpdateClubMemberDto } from './dto/update-club-member.dto';

import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

@Injectable()
export class ClubsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, dto: CreateClubDto): Promise<Club> {
    const slug = await this.allocateSlug(dto.name);

    try {
      const club = await this.prisma.$transaction(async (tx) => {
        const created = await tx.club.create({
          data: {
            name: dto.name.trim(),
            slug,
            description: dto.description.trim(),
            language: dto.language.trim(),
            rules: dto.rules.trim(),
            privacy: dto.privacy ?? 'PUBLIC',
            ownerId,
          },
        });
      
        await tx.clubMember.create({
          data: {
            clubId: created.id,
            userId: ownerId,
            role: 'OWNER',
            status: 'ACTIVE',
            joinedAt: new Date(),
          },
        });
      
        return created;
      });
      return this.toContract(club);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Club slug already exists');
      }

      throw error;
    }
  }

  private async allocateSlug(
    name: string,
    excludeClubId?: string,
  ): Promise<string> {
    const base = this.slugify(name) || 'clube';
    let candidate = base;
    let suffix = 2;

    while (true) {
      const existing = await this.prisma.club.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });

      if (!existing || existing.id === excludeClubId) {
        return candidate;
      }

      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
  }

  private slugify(name: string): string {
    return name
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
  }

  private toContract(club: {
    id: string;
    name: string;
    slug: string;
    description: string;
    language: string;
    rules: string;
    privacy: Club['privacy'];
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
  }): Club {
    return {
      id: club.id,
      name: club.name,
      slug: club.slug,
      description: club.description,
      language: club.language,
      rules: club.rules,
      privacy: club.privacy,
      ownerId: club.ownerId,
      createdAt: club.createdAt.toISOString(),
      updatedAt: club.updatedAt.toISOString(),
    };
  }

  private toCard(club: {
    id: string;
    name: string;
    slug: string;
    description: string;
    language: string;
    privacy: Club['privacy'];
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
  }): ClubCard {
    return {
      id: club.id,
      name: club.name,
      slug: club.slug,
      description: club.description,
      language: club.language,
      privacy: club.privacy,
      ownerId: club.ownerId,
      createdAt: club.createdAt.toISOString(),
      updatedAt: club.updatedAt.toISOString(),
    };
  }

  private toMemberContract(member: {
    id: string;
    clubId: string;
    userId: string;
    role: ClubMember['role'];
    status: ClubMember['status'];
    joinedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }): ClubMember {
    return {
      id: member.id,
      clubId: member.clubId,
      userId: member.userId,
      role: member.role,
      status: member.status,
      joinedAt: member.joinedAt ? member.joinedAt.toISOString() : null,
      createdAt: member.createdAt.toISOString(),
      updatedAt: member.updatedAt.toISOString(),
    };
  }  

  private isOwner(userId: string, club: { ownerId: string }): boolean {
    return club.ownerId === userId;
  }

  private async requireVisibleClub(userId: string, clubId: string) {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });
  
    if (!club) {
      throw new NotFoundException('Club not found');
    }
  
    const membership = await this.findMembership(club.id, userId);
    const canSeeClub =
      this.canDiscoverClub(userId, club) ||
      membership?.status === 'ACTIVE' ||
      membership?.status === 'INVITED';
  
    if (!canSeeClub) {
      throw new NotFoundException('Club not found');
    }
  
    return { club, membership };
  }
  
  private async requireOwnerClub(userId: string, clubId: string) {
    const { club, membership } = await this.requireVisibleClub(userId, clubId);
  
    if (
      !this.isOwner(userId, club) ||
      membership?.status !== 'ACTIVE' ||
      membership.role !== 'OWNER'
    ) {
      throw new ForbiddenException('Only the club owner can do this');
    }
  
    return club;
  }
  
  private async requireStaffClub(userId: string, clubId: string) {
    const { club, membership } = await this.requireVisibleClub(userId, clubId);
  
    const isStaff =
      membership?.status === 'ACTIVE' &&
      (membership.role === 'OWNER' || membership.role === 'MODERATOR');
  
    if (!isStaff) {
      throw new ForbiddenException(
        'Only the club owner or a moderator can do this',
      );
    }
  
    return club;
  }

  private canDiscoverClub(
    userId: string,
    club: { ownerId: string; privacy: Club['privacy'] },
  ): boolean {
    if (this.isOwner(userId, club)) {
      return true;
    }

    return club.privacy === 'PUBLIC' || club.privacy === 'PRIVATE';
  }

  private async findMembership(clubId: string, userId: string) {
    return this.prisma.clubMember.findUnique({
      where: { clubId_userId: { clubId, userId } },
    });
  }

  private async requireUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
  
    if (!user) {
      throw new NotFoundException('User not found');
    }
  
    return user;
  }
  
  private canViewClubInterior(
    club: { privacy: Club['privacy'] },
    membership: { status: string } | null,
  ): boolean {
    if (club.privacy === 'PUBLIC') {
      return true;
    }
  
    return membership?.status === 'ACTIVE';
  }

  async findAll(userId: string): Promise<ClubCard[]> {
    const clubs = await this.prisma.club.findMany({
      where: {
        OR: [
          { privacy: 'PUBLIC' },
          { privacy: 'PRIVATE' },
          { ownerId: userId },
          {
            members: {
              some: {
                userId,
                status: { in: ['ACTIVE', 'INVITED'] },
              },
            },
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
    });
  
    return clubs.map((club) => this.toCard(club));
  }

  async findOne(userId: string, clubId: string): Promise<Club> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });

    if (!club) {
      throw new NotFoundException('Club not found');
    }

    const membership = await this.findMembership(club.id, userId);

    if (
      club.privacy === 'INVITE_ONLY' &&
      membership?.status !== 'ACTIVE' &&
      membership?.status !== 'INVITED'
    ) {
      throw new NotFoundException('Club not found');
    }

    if (
      !this.canDiscoverClub(userId, club) &&
      membership?.status !== 'INVITED' &&
      membership?.status !== 'ACTIVE'
    ) {
      throw new NotFoundException('Club not found');
    }

    return {
      ...this.toCard(club),
      rules: this.canViewClubInterior(club, membership) ? club.rules : null,
    };
  }

  async join(userId: string, clubId: string): Promise<ClubMember> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });
  
    if (!club) {
      throw new NotFoundException('Club not found');
    }
  
    const membership = await this.findMembership(club.id, userId);
  
    if (
      club.privacy === 'INVITE_ONLY' &&
      membership?.status !== 'ACTIVE' &&
      membership?.status !== 'INVITED'
    ) {
      throw new NotFoundException('Club not found');
    }
  
    if (club.privacy === 'INVITE_ONLY') {
      throw new BadRequestException(
        'Invite-only clubs require an invitation',
      );
    }
  
    if (membership?.status === 'ACTIVE') {
      throw new ConflictException('Already a member of this club');
    }
  
    if (membership?.status === 'PENDING') {
      throw new ConflictException('Join request already pending');
    }
  
    if (membership?.status === 'INVITED') {
      throw new ConflictException('You already have an invitation to this club');
    }
  
    if (membership?.status === 'BANNED') {
      throw new ForbiddenException('You cannot join this club');
    }
  
    const isPrivate = club.privacy === 'PRIVATE';
  
    try {
      const created = await this.prisma.clubMember.create({
        data: {
          clubId: club.id,
          userId,
          role: 'MEMBER',
          status: isPrivate ? 'PENDING' : 'ACTIVE',
          joinedAt: isPrivate ? null : new Date(),
        },
      });
  
      return this.toMemberContract(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Already a member of this club');
      }
  
      throw error;
    }
  }

  async listMembers(userId: string, clubId: string): Promise<ClubMember[]> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });
  
    if (!club) {
      throw new NotFoundException('Club not found');
    }
  
    const membership = await this.findMembership(club.id, userId);
  
    if (
      club.privacy === 'INVITE_ONLY' &&
      membership?.status !== 'ACTIVE' &&
      membership?.status !== 'INVITED'
    ) {
      throw new NotFoundException('Club not found');
    }
  
    if (club.privacy !== 'PUBLIC' && membership?.status !== 'ACTIVE') {
      throw new ForbiddenException('Only active members can list club members');
    }
  
    const members = await this.prisma.clubMember.findMany({
      where: {
        clubId: club.id,
        status: 'ACTIVE',
      },
      orderBy: { joinedAt: 'asc' },
    });
  
    return members.map((member) => this.toMemberContract(member));
  }

  async listRequests(userId: string, clubId: string): Promise<ClubMember[]> {
    const club = await this.requireOwnerClub(userId, clubId);
  
    const requests = await this.prisma.clubMember.findMany({
      where: {
        clubId: club.id,
        status: 'PENDING',
      },
      orderBy: { createdAt: 'asc' },
    });
  
    return requests.map((member) => this.toMemberContract(member));
  }

  async update(
    userId: string,
    clubId: string,
    dto: UpdateClubDto,
  ): Promise<Club> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });

    if (!club || !this.canDiscoverClub(userId, club)) {
      throw new NotFoundException('Club not found');
    }

    if (!this.isOwner(userId, club)) {
      throw new ForbiddenException('Only the club owner can update this club');
    }

    const data: {
      name?: string;
      slug?: string;
      description?: string;
      language?: string;
      rules?: string;
      privacy?: Club['privacy'];
    } = {};

    if (dto.name !== undefined) {
      const name = dto.name.trim();
      data.name = name;

      if (name !== club.name) {
        data.slug = await this.allocateSlug(name, club.id);
      }
    }

    if (dto.description !== undefined) {
      data.description = dto.description.trim();
    }

    if (dto.language !== undefined) {
      data.language = dto.language.trim();
    }

    if (dto.rules !== undefined) {
      data.rules = dto.rules.trim();
    }

    if (dto.privacy !== undefined) {
      data.privacy = dto.privacy;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('No club fields to update');
    }

    const updated = await this.prisma.club.update({
      where: { id: club.id },
      data,
    });

    return this.toContract(updated);
  }

  async remove(
    userId: string,
    clubId: string,
    confirm: boolean,
  ): Promise<void> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });

    if (!club || !this.canDiscoverClub(userId, club)) {
      throw new NotFoundException('Club not found');
    }

    if (!this.isOwner(userId, club)) {
      throw new ForbiddenException('Only the club owner can delete this club');
    }

    if (!confirm) {
      throw new BadRequestException('Club deletion requires confirmation');
    }

    await this.prisma.club.delete({
      where: { id: club.id },
    });
  }

  async approveRequest(
    ownerId: string,
    clubId: string,
    targetUserId: string,
  ): Promise<ClubMember> {
    const club = await this.requireOwnerClub(ownerId, clubId);
  
    const membership = await this.findMembership(club.id, targetUserId);
  
    if (!membership || membership.status !== 'PENDING') {
      throw new NotFoundException('Join request not found');
    }
  
    const updated = await this.prisma.clubMember.update({
      where: { id: membership.id },
      data: {
        status: 'ACTIVE',
        joinedAt: new Date(),
      },
    });
  
    return this.toMemberContract(updated);
  }

  async rejectRequest(
    ownerId: string,
    clubId: string,
    targetUserId: string,
  ): Promise<void> {
    const club = await this.requireOwnerClub(ownerId, clubId);
  
    const membership = await this.findMembership(club.id, targetUserId);
  
    if (!membership || membership.status !== 'PENDING') {
      throw new NotFoundException('Join request not found');
    }
  
    await this.prisma.clubMember.delete({
      where: { id: membership.id },
    });
  }

  async invite(
    ownerId: string,
    clubId: string,
    dto: InviteClubDto,
  ): Promise<ClubMember> {
    const club = await this.requireOwnerClub(ownerId, clubId);
  
    if (club.privacy !== 'INVITE_ONLY') {
      throw new BadRequestException(
        'Invitations are only available for invite-only clubs',
      );
    }
  
    if (dto.userId === ownerId) {
      throw new BadRequestException('You cannot invite yourself');
    }
  
    await this.requireUser(dto.userId);
  
    const existing = await this.findMembership(club.id, dto.userId);
  
    if (existing) {
      throw new ConflictException('User already has a membership in this club');
    }
  
    try {
      const created = await this.prisma.clubMember.create({
        data: {
          clubId: club.id,
          userId: dto.userId,
          role: 'MEMBER',
          status: 'INVITED',
          joinedAt: null,
        },
      });
  
      return this.toMemberContract(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'User already has a membership in this club',
        );
      }
  
      throw error;
    }
  }

  async listInvites(userId: string, clubId: string): Promise<ClubMember[]> {
    const club = await this.requireOwnerClub(userId, clubId);
  
    const invites = await this.prisma.clubMember.findMany({
      where: {
        clubId: club.id,
        status: 'INVITED',
      },
      orderBy: { createdAt: 'asc' },
    });
  
    return invites.map((member) => this.toMemberContract(member));
  }

  async acceptInvite(userId: string, clubId: string): Promise<ClubMember> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });
  
    if (!club) {
      throw new NotFoundException('Club not found');
    }
  
    const membership = await this.findMembership(club.id, userId);
  
    if (!membership || membership.status !== 'INVITED') {
      throw new NotFoundException('Invitation not found');
    }
  
    const updated = await this.prisma.clubMember.update({
      where: { id: membership.id },
      data: {
        status: 'ACTIVE',
        joinedAt: new Date(),
      },
    });
  
    return this.toMemberContract(updated);
  }

  async declineInvite(userId: string, clubId: string): Promise<void> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });
  
    if (!club) {
      throw new NotFoundException('Club not found');
    }
  
    const membership = await this.findMembership(club.id, userId);
  
    if (!membership || membership.status !== 'INVITED') {
      throw new NotFoundException('Invitation not found');
    }
  
    await this.prisma.clubMember.delete({
      where: { id: membership.id },
    });
  }

  async leave(userId: string, clubId: string): Promise<void> {
    const club = await this.prisma.club.findUnique({
      where: { id: clubId },
    });
  
    if (!club) {
      throw new NotFoundException('Club not found');
    }
  
    const membership = await this.findMembership(club.id, userId);
  
    if (
      club.privacy === 'INVITE_ONLY' &&
      membership?.status !== 'ACTIVE' &&
      membership?.status !== 'INVITED'
    ) {
      throw new NotFoundException('Club not found');
    }
  
    if (!membership || membership.status !== 'ACTIVE') {
      throw new ForbiddenException('Only active members can leave this club');
    }
  
    if (membership.role === 'OWNER' || club.ownerId === userId) {
      throw new ConflictException(
        'The club owner cannot leave while still owning the club',
      );
    }
  
    await this.prisma.clubMember.delete({
      where: { id: membership.id },
    });
  }

  async removeMember(
    actorId: string,
    clubId: string,
    targetUserId: string,
  ): Promise<void> {
    const club = await this.requireStaffClub(actorId, clubId);
    const actor = await this.findMembership(club.id, actorId);
  
    if (targetUserId === actorId) {
      throw new BadRequestException('Use leave to exit the club');
    }
  
    const membership = await this.findMembership(club.id, targetUserId);
  
    if (!membership || membership.status !== 'ACTIVE') {
      throw new NotFoundException('Club member not found');
    }
  
    if (membership.role === 'OWNER') {
      throw new ForbiddenException('The club owner cannot be removed');
    }
  
    if (membership.role === 'MODERATOR' && actor?.role !== 'OWNER') {
      throw new ForbiddenException('Only the club owner can remove a moderator');
    }
  
    await this.prisma.clubMember.delete({
      where: { id: membership.id },
    });
  }

  async updateMemberRole(
    ownerId: string,
    clubId: string,
    targetUserId: string,
    dto: UpdateClubMemberDto,
  ): Promise<ClubMember> {
    const club = await this.requireOwnerClub(ownerId, clubId);
  
    if (targetUserId === ownerId) {
      throw new BadRequestException('The club owner cannot change their own role');
    }
  
    const membership = await this.findMembership(club.id, targetUserId);
  
    if (!membership || membership.status !== 'ACTIVE') {
      throw new NotFoundException('Club member not found');
    }
  
    if (membership.role === 'OWNER') {
      throw new ForbiddenException('The club owner role cannot be changed');
    }
  
    const updated = await this.prisma.clubMember.update({
      where: { id: membership.id },
      data: { role: dto.role },
    });
  
    return this.toMemberContract(updated);
  }
}
