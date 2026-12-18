import type { ApiClient, RequestOptions } from '../http/types';
import type { OffsetPage } from '../query/pagination';

type ParamValue = string | number | boolean | undefined | null;

/** Extra query-string filters of `getList`. */
export type DataFilters = Record<string, ParamValue>;

/** Parameters of `DataProvider.getList`. */
export interface GetListParams {
  pagination?: { page?: number; pageSize?: number };
  sort?: { field: string; order?: 'asc' | 'desc' };
  filters?: DataFilters;
}

/** Outcome of `deleteMany`: per-id successes and failures. */
export interface DeleteManyResult<T> {
  deleted: { id: string | number; data: T }[];
  failed: { id: string | number; error: unknown }[];
}

/** CRUD adapter the data hooks talk to (react-admin/refine style). */
export interface DataProvider {
  getList<T>(resource: string, params?: GetListParams): Promise<OffsetPage<T>>;
  getOne<T>(resource: string, id: string | number): Promise<T>;
  getMany<T>(resource: string, ids: (string | number)[]): Promise<T[]>;
  create<T>(resource: string, data: unknown): Promise<T>;
  update<T>(resource: string, id: string | number, data: unknown): Promise<T>;
  deleteOne<T>(resource: string, id: string | number): Promise<T>;
  deleteMany?<T>(resource: string, ids: (string | number)[]): Promise<DeleteManyResult<T>>;
}

/** Options of `createDataProvider`: the backend's parameter names. */
export interface DataProviderOptions {
  /** Default `"page"`. */
  pageParam?: string;
  /** Default `"size"`. */
  sizeParam?: string;
  /** Default `"order_by"`. */
  sortFieldParam?: string;
  /** Default `"ascending"`. */
  sortOrderParam?: string;
  /** Send the order as a boolean (`true` = asc). Default `true`. */
  sortOrderAsBoolean?: boolean;
  /** Default `"patch"`. */
  updateMethod?: 'patch' | 'put';
  /** Path builder. Default `/${resource}` and `/${resource}/${id}`. */
  buildPath?: (resource: string, id?: string | number) => string;
}

/**
 * Deletes ids one by one, collecting successes and failures instead of
 * failing on the first error.
 *
 * @param provider - Something with `deleteOne`.
 * @param resource - The resource.
 * @param ids - Ids to delete.
 * @returns Per-id outcome.
 */
export async function deleteEach<T>(
  provider: Pick<DataProvider, 'deleteOne'>,
  resource: string,
  ids: (string | number)[]
): Promise<DeleteManyResult<T>> {
  const settled = await Promise.allSettled(ids.map((id) => provider.deleteOne<T>(resource, id)));
  const result: DeleteManyResult<T> = { deleted: [], failed: [] };
  settled.forEach((outcome, index) => {
    const id = ids[index];
    if (outcome.status === 'fulfilled') result.deleted.push({ id, data: outcome.value });
    else result.failed.push({ id, error: outcome.reason });
  });
  return result;
}

const DOT_SEGMENTS: ReadonlySet<string> = new Set(['', '.', '..']);

/**
 * Encodes a record id as one URL path segment. Refuses `null`, empty and
 * dot-segment ids, which would otherwise resolve to another path.
 *
 * @param id - The record id.
 * @returns The encoded segment.
 * @throws {TypeError} On an unusable id.
 */
export function encodeIdSegment(id: string | number): string {
  if (id == null) throw new TypeError(`Invalid record id ${String(id)}: a record id is required.`);
  const raw = String(id);
  if (DOT_SEGMENTS.has(raw)) {
    throw new TypeError(`Invalid record id ${JSON.stringify(raw)}: it would resolve as a path dot-segment.`);
  }
  return encodeURIComponent(raw);
}

const defaultBuildPath = (resource: string, id?: string | number): string =>
  id == null ? `/${resource}` : `/${resource}/${id}`;

/**
 * Builds a `DataProvider` over an `ApiClient` (from `createApiClient`) for a
 * FastAPI-style REST backend.
 *
 * @param client - The API client.
 * @param options - Parameter names and path builder.
 * @returns The provider.
 */
export function createDataProvider(client: ApiClient, options: DataProviderOptions = {}): DataProvider {
  const {
    pageParam = 'page',
    sizeParam = 'size',
    sortFieldParam = 'order_by',
    sortOrderParam = 'ascending',
    sortOrderAsBoolean = true,
    updateMethod = 'patch',
    buildPath = defaultBuildPath,
  } = options;

  const provider: DataProvider = {
    getList<T>(resource: string, params: GetListParams = {}): Promise<OffsetPage<T>> {
      const { pagination, sort, filters } = params;
      const query: Record<string, ParamValue> = { ...filters };
      if (pagination?.page != null) query[pageParam] = pagination.page;
      if (pagination?.pageSize != null) query[sizeParam] = pagination.pageSize;
      if (sort?.field) {
        const order = sort.order ?? 'asc';
        query[sortFieldParam] = sort.field;
        query[sortOrderParam] = sortOrderAsBoolean ? order === 'asc' : order;
      }
      const requestOptions: RequestOptions = { params: query };
      return client.get<OffsetPage<T>>(buildPath(resource), requestOptions);
    },
    async getOne<T>(resource: string, id: string | number): Promise<T> {
      return client.get<T>(buildPath(resource, encodeIdSegment(id)));
    },
    getMany<T>(resource: string, ids: (string | number)[]): Promise<T[]> {
      return Promise.all(ids.map((id) => provider.getOne<T>(resource, id)));
    },
    create<T>(resource: string, data: unknown): Promise<T> {
      return client.post<T>(buildPath(resource), { body: data });
    },
    async update<T>(resource: string, id: string | number, data: unknown): Promise<T> {
      const path = buildPath(resource, encodeIdSegment(id));
      return updateMethod === 'put' ? client.put<T>(path, { body: data }) : client.patch<T>(path, { body: data });
    },
    async deleteOne<T>(resource: string, id: string | number): Promise<T> {
      return client.delete<T>(buildPath(resource, encodeIdSegment(id)));
    },
    deleteMany<T>(resource: string, ids: (string | number)[]): Promise<DeleteManyResult<T>> {
      return deleteEach<T>(provider, resource, ids);
    },
  };
  return provider;
}
