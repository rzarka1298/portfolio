// Editorial case studies for the verified PRs in mergedPullRequests.json.
// A feed entry without a matching repo and PR number is ready for a write-up.
export interface MergedContribution {
  slug: string;
  repo: string;
  project: string;
  pr: number;
  issue: number;
  merged: string;
  title: string;
  headline: string;
  outcome: string;
  bug: string;
  example: { label: string; value: string }[];
  flow: { label: string; detail: string; changed?: boolean }[];
  decisions: string[];
  verification: string[];
  release?: { tag: string; url: string };
}

export const mergedContributions: MergedContribution[] = [
  {
    slug: 'arrow-go-1801',
    repo: 'apache/arrow-go',
    project: 'Apache Arrow Go',
    pr: 1801,
    issue: 1798,
    merged: '2026-12-15',
    title: 'fix(parquet/pqarrow): reject incomplete extension storage projections',
    headline: 'Catch incomplete Variant reads before decoding',
    outcome: 'The Parquet reader now tells callers which columns to select before it reads any values.',
    bug: 'Parquet stores a Variant in two binary columns, metadata and value. A caller could ask Arrow Go to read either column on its own. The reader pruned the underlying struct to that one field but kept the logical Variant type, which requires both. When Arrow built the array, its storage check panicked. ReadRowGroups caught the panic and returned a storage mismatch error.',
    example: [
      { label: 'Full selection', value: 'metadata + value → Variant' },
      { label: 'Partial selection after fix', value: 'metadata or value → arrow.ErrInvalid' },
    ],
    flow: [
      { label: 'Parquet file', detail: 'The caller selects row groups and physical column indices.' },
      { label: 'Field reader', detail: 'getReader builds child readers and compares the projected struct with the extension’s required storage.', changed: true },
      { label: 'Arrow array', detail: 'A complete selection reaches the extension reader, which wraps the storage as a typed Variant.' },
    ],
    decisions: [
      'An in-memory file containing one object isolated the failure. Reading both columns returned the original value. Reading each column separately failed, pointing to column selection rather than the stored bytes.',
      'One prototype returned the selected bytes as a plain struct. The bytes were correct, but a file with explicit extension metadata still advertised the partial struct as a complete Variant. The reader already had both schemas during setup, so it could check compatibility there.',
    ],
    verification: [
      'The merged change applies Arrow’s type equality check during reader construction. On a mismatch it releases the temporary storage reader and returns an error naming the field and extension and asking the caller to select all storage columns.',
      'The regression test writes a Variant with its Arrow schema and requests each column separately. Both partial selections return the diagnostic during setup. A full read checks the values and the Variant type. The affected packages also passed race-detector and assembly-disabled runs.',
    ],
  },
  {
    slug: 'oapi-codegen-dd-214',
    repo: 'doordash-oss/oapi-codegen-dd',
    project: 'DoorDash OpenAPI Codegen',
    pr: 214,
    issue: 194,
    merged: '2026-12-14',
    title: 'Format floating-point path parameters as plain decimals',
    headline: 'Send decimal numbers intact in URL paths',
    outcome: 'Generated Go clients send plain decimal path segments that servers can parse as written.',
    bug: 'Passing 1000000 as a price parameter produced an HTTP request for /prices/1e+06. Small values had the same problem, including negative numbers. The numeric value survived, but the spelling of the URL changed. A server expecting a plain decimal path segment could reject the request.',
    example: [
      { label: 'Request before fix', value: 'GET /prices/1e+06' },
      { label: 'Request after fix', value: 'GET /prices/1000000' },
    ],
    flow: [
      { label: 'Generated Go client', detail: 'GetPathParams converts typed options into a map via JSON. Numbers reach the runtime as float64.' },
      { label: 'Path formatter', detail: 'replacePathPlaceholders writes each named value into the URL before the runtime builds the request.', changed: true },
      { label: 'HTTP server', detail: 'Routing sees the characters in the request path. Query parameters use a separate encoder.' },
    ],
    decisions: [
      'A local HTTP server captured the exact request target. Large and small floats arrived in exponent form, while ordinary decimals, integers and strings arrived as expected. This narrowed the change to how the shared HTTP runtime substitutes floating-point path values.',
      'Generated operations share that formatter, and callers can also pass float32 values directly. Formatting at each value’s original precision avoids extra digits from widening a float32. Handling only floats also preserves literal strings such as “1e6”.',
    ],
    verification: [
      'The formatter now uses fixed-point notation and the shortest decimal that round-trips at the original float width. The server receives /prices/1000000 for a million and /prices/0.00001 for a hundred-thousandth.',
      'All six loopback regression cases passed after the fix. A freshly generated client sent the expected paths for three representative requests, and the root Go suite and client example tests passed. DoorDash shipped the change in v3.77.4.',
    ],
    release: { tag: 'v3.77.4', url: 'https://github.com/doordash-oss/oapi-codegen-dd/releases/tag/v3.77.4' },
  },
];
