export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, ...rest } = options;

  const isBinary =
    body instanceof ArrayBuffer || body instanceof Uint8Array || body instanceof Blob;

  const finalHeaders: Record<string, string> = {
    'X-Requested-With': 'KDMP-Mart',
    ...(headers as Record<string, string> | undefined),
  };

  if (body !== undefined && !isBinary && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      credentials: 'include',
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : isBinary
            ? (body as BodyInit)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server lokal KDMP TUKUM MART. Pastikan server lokal sedang berjalan.',
      0,
      'NETWORK_OFFLINE'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Permintaan gagal (${response.status}).`,
      response.status,
      data?.code
    );
  }

  return data as T;
}
