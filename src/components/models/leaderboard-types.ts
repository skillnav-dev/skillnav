export type LeaderboardDomainId =
  | "coding"
  | "science"
  | "office"
  | "knowledge"
  | "preference";

export interface LeaderboardDomain {
  id: LeaderboardDomainId;
  label: string;
  weight: number;
}

export interface LeaderboardBenchmark {
  id: string;
  name: string;
  domain: LeaderboardDomainId;
  org: string;
  url: string;
  models: number;
}

export interface LeaderboardDataSource {
  name: string;
  url: string;
  license: string;
}

export interface LeaderboardPrice {
  openrouterId: string;
  prompt: number;
  completion: number;
  cacheRead: number | null;
}

export interface LeaderboardModel {
  key: string;
  name: string;
  organization: string;
  isChinese: boolean;
  isOpen: boolean;
  releaseDate: string;
  score: number;
  domains: Record<LeaderboardDomainId, { score: number; evals: number }>;
  coverage: number;
  evals: { id: string; raw: number }[];
  price: LeaderboardPrice | null;
  rank: number | null;
  unrankedReason: string | null;
  valueIndex: number | null;
}

export interface LeaderboardData {
  updatedAt: string;
  methodVersion: string;
  domains: LeaderboardDomain[];
  dataSources: LeaderboardDataSource[];
  benchmarks: LeaderboardBenchmark[];
  models: LeaderboardModel[];
}
