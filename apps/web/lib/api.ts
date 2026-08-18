import { supabase } from './supabase';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';

/**
 * A wrapper around the native fetch API that automatically injects the current 
 * user's Supabase JWT token into the Authorization header.
 */
export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  console.log('DEBUG apiFetch - Session:', !!session, 'Token:', !!session?.access_token, 'Error:', sessionError);

  const headers = new Headers(options.headers || {});
  
  if (session?.access_token) {
    headers.set('Authorization', `Bearer ${session.access_token}`);
  } else {
    console.warn('DEBUG apiFetch - NO ACCESS TOKEN FOUND IN SESSION!');
  }
  
  // Set default content type to JSON if not explicitly set
  if (!headers.has('Content-Type') && options.method !== 'GET') {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (err: any) {
    console.warn(`[apiFetch] Could not reach backend server at ${API_BASE_URL}${endpoint}:`, err?.message || err);
    return null;
  }

  // Handle common HTTP errors
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      console.warn(`[apiFetch] Unauthorized or Forbidden (${response.status}) at ${endpoint}. Using fallback.`);
      return null;
    }

    const errorData = await response.json().catch(() => null);
    let errorMessage = `API Error: ${response.status} ${response.statusText}`;
    
    if (errorData?.message) {
      errorMessage = Array.isArray(errorData.message) 
        ? errorData.message.join(', ') 
        : errorData.message;
    }
    
    console.warn(`[apiFetch] HTTP ${response.status} error:`, errorMessage);
    return null;
  }

  // Handle empty responses (like a 204 No Content)
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
