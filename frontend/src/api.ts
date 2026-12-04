const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api';

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  branchId?: string | number | null
): Promise<T> {
  const token = localStorage.getItem('vet_token') || 'demo-admin-token-bolivia-vet-2026';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (branchId && branchId !== 'all') {
    headers['X-Branch-Id'] = String(branchId);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || `Error HTTP ${response.status}`);
  }
  return data as T;
}

