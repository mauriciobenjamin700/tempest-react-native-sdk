import { applyFilters } from '../FilterBar/filterApply';
import {
  describeFilter,
  type Filter,
  type FilterField,
  filtersFromSearchParams,
  filtersToSearchParams,
  operatorsFor,
} from '../FilterBar/filterModel';
import { filtersToQueryParams } from '../FilterBar/filterQuery';

const FIELDS: FilterField[] = [
  { name: 'titulo', label: 'Título', type: 'text' },
  { name: 'total', label: 'Total', type: 'number' },
  { name: 'criadoEm', label: 'Criado em', type: 'date' },
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { value: 'paid', label: 'Pago' },
      { value: 'sent', label: 'Enviado' },
    ],
  },
  { name: 'name', label: 'Nome', type: 'text' },
];

const ROWS = [
  { titulo: 'Nota 10', total: 100, criadoEm: '2026-03-05T13:00:00', status: 'paid', tags: ['a'] },
  { titulo: 'nota 2', total: 9, criadoEm: '2026-01-20T09:00:00', status: 'sent', tags: [] },
  { titulo: 'Recibo', total: 0, criadoEm: '2026-06-30T23:30:00', status: null, tags: ['b'] },
];

const titles = (rows: typeof ROWS) => rows.map((row) => row.titulo);

describe('filter model', () => {
  test('operatorsFor follows the field type unless overridden', () => {
    expect(operatorsFor(FIELDS[0])).toEqual(['contains', 'eq', 'ne', 'empty', 'notEmpty']);
    expect(operatorsFor({ ...FIELDS[1], operators: ['gt'] })).toEqual(['gt']);
  });

  test('describeFilter resolves select labels and between ranges per locale', () => {
    expect(describeFilter({ field: 'status', operator: 'eq', value: 'paid' }, FIELDS)).toBe('Status é Pago');
    expect(
      describeFilter({ field: 'total', operator: 'between', value: ['1', '5'] }, FIELDS, 'en')
    ).toBe('Total between 1 and 5');
  });

  test('search params round-trip and drop what does not parse', () => {
    const filters: Filter[] = [
      { field: 'status', operator: 'in', value: ['paid', 'sent'] },
      { field: 'titulo', operator: 'empty' },
    ];
    const params = filtersToSearchParams(filters);

    expect(params.toString()).toBe('status=in%3Apaid%7Csent&titulo=empty');
    params.append('unknown', 'eq:x');
    params.append('total', 'contains:1');
    expect(filtersFromSearchParams(params, FIELDS)).toEqual(filters);
  });

  test('reads the Expo Router params object, repeated fields as arrays', () => {
    const params: Record<string, string | string[] | undefined> = {
      status: ['eq:paid', 'eq:sent'],
      titulo: 'contains:nota',
      unknown: 'eq:x',
      total: undefined,
    };
    expect(filtersFromSearchParams(params, FIELDS)).toEqual([
      { field: 'status', operator: 'eq', value: 'paid' },
      { field: 'status', operator: 'eq', value: 'sent' },
      { field: 'titulo', operator: 'contains', value: 'nota' },
    ]);
  });

  test('writes an Expo Router params object that round-trips', () => {
    const filters: Filter[] = [
      { field: 'status', operator: 'eq', value: 'paid' },
      { field: 'status', operator: 'eq', value: 'sent' },
      { field: 'total', operator: 'between', value: ['1', '5'] },
      { field: 'titulo', operator: 'empty' },
    ];
    const params: Record<string, string | string[]> = filtersToSearchParams(filters, { format: 'object' });
    expect(params).toEqual({ status: ['eq:paid', 'eq:sent'], total: 'between:1|5', titulo: 'empty' });
    expect(filtersFromSearchParams(params, FIELDS)).toEqual(filters);
  });
});

describe('applyFilters', () => {
  test('compares numbers numerically, text case-insensitively and dates by day', () => {
    expect(titles(applyFilters(ROWS, [{ field: 'total', operator: 'gt', value: '10' }]))).toEqual(['Nota 10']);
    expect(titles(applyFilters(ROWS, [{ field: 'titulo', operator: 'contains', value: 'NOTA' }]))).toEqual([
      'Nota 10',
      'nota 2',
    ]);
    expect(
      titles(applyFilters(ROWS, [{ field: 'criadoEm', operator: 'gte', value: '2026-03-05' }]))
    ).toEqual(['Nota 10', 'Recibo']);
  });

  test('between orders a reversed range and empty treats [] and null as empty', () => {
    expect(
      titles(applyFilters(ROWS, [{ field: 'total', operator: 'between', value: ['50', '0'] }]))
    ).toEqual(['nota 2', 'Recibo']);
    expect(titles(applyFilters(ROWS, [{ field: 'status', operator: 'empty' }]))).toEqual(['Recibo']);
    expect(titles(applyFilters(ROWS, [{ field: 'tags', operator: 'empty' }]))).toEqual(['nota 2']);
  });

  test('skips incomplete filters and combines the rest with AND', () => {
    expect(applyFilters(ROWS, [{ field: 'titulo', operator: 'contains', value: '' }])).toHaveLength(3);
    expect(
      titles(
        applyFilters(ROWS, [
          { field: 'status', operator: 'ne', value: 'paid' },
          { field: 'total', operator: 'lt', value: '5' },
        ])
      )
    ).toEqual(['Recibo']);
  });
});

describe('filtersToQueryParams', () => {
  test('encodes the tempest-fastapi-sdk <column>__<op> dialect', () => {
    const params = filtersToQueryParams([
      { field: 'name', operator: 'eq', value: 'Ana' },
      { field: 'total', operator: 'between', value: ['9', '1'] },
      { field: 'status', operator: 'in', value: ['paid', 'sent'] },
      { field: 'titulo', operator: 'notEmpty' },
    ]);

    expect(params.toString()).toBe(
      'name__iexact=Ana&total__between=1&total__between=9&status__in=paid&status__in=sent&titulo__isnull=false'
    );
  });

  test('accepts dialect overrides', () => {
    const params = filtersToQueryParams([{ field: 'name', operator: 'ne', value: 'x' }], {
      substringColumns: [],
      operatorSuffix: { ne: '__exclude' },
    });
    expect(params.toString()).toBe('name__exclude=x');
  });
});
