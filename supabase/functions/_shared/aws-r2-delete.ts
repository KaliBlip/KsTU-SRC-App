const encoder = new TextEncoder();

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('');
}

async function sha256(value: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function hmac(key: ArrayBuffer | Uint8Array, value: string): Promise<ArrayBuffer> {
  const rawKey = key instanceof Uint8Array ? key : new Uint8Array(key);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    rawKey as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(value));
}

function encode(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function encodeKey(value: string): string {
  return value.split('/').map(encode).join('/');
}

function canonicalQuery(params: Array<[string, string]>): string {
  return params
    .map(([key, value]) => [encode(key), encode(value)] as const)
    .sort(([aKey, aValue], [bKey, bValue]) =>
      aKey === bKey ? aValue.localeCompare(bValue) : aKey.localeCompare(bKey),
    )
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
}

type R2Credentials = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
};

async function signedRequest(
  credentials: R2Credentials,
  method: 'GET' | 'DELETE',
  bucket: string,
  key?: string,
  query: Array<[string, string]> = [],
): Promise<Response> {
  const host = `${credentials.accountId}.r2.cloudflarestorage.com`;
  const path = `/${encode(bucket)}${key ? `/${encodeKey(key)}` : ''}`;
  const queryString = canonicalQuery(query);
  const now = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = now.slice(0, 8);
  const region = 'auto';
  const service = 's3';
  const payloadHash = await sha256('');
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const canonicalHeaders =
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${now}\n`;
  const canonicalRequest = [
    method,
    path,
    queryString,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');
  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    now,
    scope,
    await sha256(canonicalRequest),
  ].join('\n');
  const dateKey = await hmac(encoder.encode(`AWS4${credentials.secretAccessKey}`), dateStamp);
  const regionKey = await hmac(dateKey, region);
  const serviceKey = await hmac(regionKey, service);
  const signingKey = await hmac(serviceKey, 'aws4_request');
  const signature = hex(await hmac(signingKey, stringToSign));
  const authorization =
    `AWS4-HMAC-SHA256 Credential=${credentials.accessKeyId}/${scope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;
  const url = `https://${host}${path}${queryString ? `?${queryString}` : ''}`;

  return fetch(url, {
    method,
    headers: {
      Authorization: authorization,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': now,
    },
  });
}

function xmlValue(value: string): string {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'");
}

/** Removes all R2 objects stored beneath a user-owned key prefix. */
export async function deleteR2Prefix(
  credentials: R2Credentials,
  bucket: string,
  prefix: string,
): Promise<void> {
  let continuationToken: string | undefined;
  let pageCount = 0;

  do {
    if (++pageCount > 1000) throw new Error('Too many stored objects to delete safely.');
    const query: Array<[string, string]> = [
      ['list-type', '2'],
      ['prefix', prefix],
    ];
    if (continuationToken) query.push(['continuation-token', continuationToken]);

    const listResponse = await signedRequest(credentials, 'GET', bucket, undefined, query);
    if (!listResponse.ok) throw new Error(`Could not list user files (${listResponse.status}).`);
    const xml = await listResponse.text();
    const keys = Array.from(xml.matchAll(/<Key>([\s\S]*?)<\/Key>/g), (match) =>
      xmlValue(match[1]),
    );

    for (let index = 0; index < keys.length; index += 8) {
      const responses = await Promise.all(
        keys.slice(index, index + 8).map((key) =>
          signedRequest(credentials, 'DELETE', bucket, key),
        ),
      );
      const failed = responses.find((response) => !response.ok);
      if (failed) throw new Error(`Could not remove a user file (${failed.status}).`);
    }

    const token = xml.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/);
    continuationToken = token ? xmlValue(token[1]) : undefined;
  } while (continuationToken);
}

/** Deletes a specific list of R2 object keys in small parallel batches. */
export async function deleteR2Keys(
  credentials: R2Credentials,
  bucket: string,
  keys: string[],
): Promise<void> {
  const uniqueKeys = Array.from(
    new Set(keys.map((k) => k.replace(/^\/+/, '').trim()).filter(Boolean)),
  );
  for (let index = 0; index < uniqueKeys.length; index += 8) {
    const responses = await Promise.all(
      uniqueKeys.slice(index, index + 8).map((key) =>
        signedRequest(credentials, 'DELETE', bucket, key),
      ),
    );
    const failed = responses.find((response) => !response.ok && response.status !== 404);
    if (failed) throw new Error(`Could not remove a media file (${failed.status}).`);
  }
}
