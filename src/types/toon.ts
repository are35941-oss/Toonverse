export type ContentType = 'Series' | 'Movie';
export type ContentOrigin = 'Indian' | 'Non-Indian';
export type DubBadgeType = 'Official Hindi' | 'AI Dub';
export type AudioTrackOption = 'Official Hindi Dub' | 'AI Hindi Dub (HQ)' | 'Original Audio';
export type OfficialPlatform =
  | 'YouTube Official'
  | 'Muse India'
  | 'JioHotstar'
  | 'Crunchyroll';

export type RowCategoryKey =
  | 'trending'
  | 'indian-classics'
  | 'international-anime'
  | 'cartoon-movies';

export type NavSection =
  | 'home'
  | 'indian'
  | 'anime-international'
  | 'movies'
  | 'watchlist';

export type FilterPill =
  | 'All'
  | 'Indian'
  | 'Anime'
  | 'Movies'
  | 'Official Hindi';

export type PlatformFilter = 'All Platforms' | OfficialPlatform;

export type PosterMotif =
  | 'palace'
  | 'warrior'
  | 'scifi'
  | 'shinobi'
  | 'gadgets'
  | 'bazaar'
  | 'mythic'
  | 'school'
  | 'cop'
  | 'flute'
  | 'mace'
  | 'mecha'
  | 'jungle'
  | 'cosmic'
  | 'train'
  | 'sorcery'
  | 'monster'
  | 'spider'
  | 'spy'
  | 'elemental'
  | 'slapstick'
  | 'cavern'
  | 'shuriken'
  | 'cape'
  | 'beyblade'
  | 'spyfamily'
  | 'onepunch';

export interface OfficialStreamLink {
  platform: OfficialPlatform;
  url: string;
  accessType: 'Free Official' | 'Free / Ad-Supported' | 'Subscription';
  note: string;
}

export interface Episode {
  id: string;
  number: number;
  title: string;
  duration: string;
  synopsis: string;
  hindiAvailable: boolean;
}

export interface Season {
  seasonNumber: number;
  title: string;
  episodes: Episode[];
}

export interface ToonItem {
  id: string;
  title: string;
  hindiTagline: string;
  type: ContentType;
  origin: ContentOrigin;
  isAnime?: boolean;
  primaryDubBadge: DubBadgeType;
  supportedDubs: ('Official Hindi Dub' | 'AI Hindi Dub')[];
  audioTracks: AudioTrackOption[];
  year: number;
  rating: number;
  durationLabel: string;
  genres: string[];
  synopsis: string;
  imageUrl?: string;
  posterTheme: {
    bgFrom: string;
    bgTo: string;
    accent: string;
    motif: PosterMotif;
  };
  officialStreams: OfficialStreamLink[];
  seasons?: Season[];
  rowCategories: RowCategoryKey[];
  isFeaturedHero?: boolean;
}
