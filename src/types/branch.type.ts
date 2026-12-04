export interface ICreateBranch {
  name: string;
  address: string;
  phone?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  isActive?: boolean;
}

export interface IUpdateBranch {
  name?: string;
  address?: string;
  phone?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  isActive?: boolean;
}

export interface IBranchListFilters {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface IBranchPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
