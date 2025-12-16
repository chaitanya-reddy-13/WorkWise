const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export interface ChatResponse {
  response: string;
  session_id: string;
  query_id: string;
}

export interface StreamChunk {
  chunk?: string;
  done?: boolean;
  error?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = MAX_RETRIES
): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options);
      
      // Don't retry on client errors (4xx) except 429 (rate limit)
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        const text = await response.text().catch(() => '');
        throw new ApiError(
          text || `Request failed with ${response.status}`,
          response.status,
          false
        );
      }
      
      // Retry on server errors (5xx) or rate limits (429)
      if (response.status >= 500 || response.status === 429) {
        if (i < retries - 1) {
          const delayMs = RETRY_DELAY * Math.pow(2, i); // Exponential backoff
          await delay(delayMs);
          continue;
        }
        const text = await response.text().catch(() => '');
        throw new ApiError(
          text || `Server error: ${response.status}`,
          response.status,
          true
        );
      }
      
      return response;
    } catch (error) {
      // Network errors - retry
      if (error instanceof TypeError && i < retries - 1) {
        const delayMs = RETRY_DELAY * Math.pow(2, i);
        await delay(delayMs);
        continue;
      }
      
      if (error instanceof ApiError) {
        throw error;
      }
      
      // Network error on last retry
      if (i === retries - 1) {
        throw new ApiError(
          'Network error: Unable to connect to server. Please check your connection.',
          0,
          true
        );
      }
    }
  }
  
  throw new ApiError('Request failed after retries', 0, false);
}

export async function sendChat(query: string, stream = false): Promise<ChatResponse> {
  const res = await fetchWithRetry(`${API_BASE_URL}/api/v1/chat/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({ query, stream }),
  });

  return res.json();
}

// Streaming throttle delay (milliseconds) - adjust this to control speed
const STREAM_DELAY_MS = 30; // 30ms delay between chunks (slower = higher number)

export async function* sendChatStream(query: string): AsyncGenerator<StreamChunk, void, unknown> {
  let response: Response;
  
  try {
    response = await fetchWithRetry(`${API_BASE_URL}/api/v1/chat/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        accept: 'text/event-stream',
      },
      body: JSON.stringify({ query, stream: true }),
    });
  } catch (error) {
    if (error instanceof ApiError) {
      yield { error: error.message };
    } else {
      yield { error: 'Failed to start streaming' };
    }
    return;
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    yield { error: text || `Stream failed with ${response.status}` };
    return;
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  
  if (!reader) {
    yield { error: 'No response body' };
    return;
  }

  let buffer = '';
  let lastYieldTime = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) break;
      
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep incomplete line in buffer
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            
            // Throttle: Add delay between chunks
            const now = Date.now();
            const timeSinceLastYield = now - lastYieldTime;
            if (timeSinceLastYield < STREAM_DELAY_MS) {
              await delay(STREAM_DELAY_MS - timeSinceLastYield);
            }
            lastYieldTime = Date.now();
            
            yield data;
            
            if (data.done || data.error) {
              return;
            }
          } catch (e) {
            // Skip invalid JSON
            console.warn('Failed to parse SSE data:', line);
          }
        }
      }
    }
  } catch (error) {
    yield { error: error instanceof Error ? error.message : 'Stream error' };
  } finally {
    reader.releaseLock();
  }
}

export interface ApiDocument {
  id: string;
  filename: string;
  fileType: string;
  status: string;
  uploadedAt: string;
}

export async function listDocuments(skip = 0, limit = 50): Promise<ApiDocument[]> {
  const res = await fetchWithRetry(
    `${API_BASE_URL}/api/v1/documents/?skip=${skip}&limit=${limit}`,
    {
      headers: { accept: 'application/json' },
    }
  );

  return res.json();
}

export async function uploadDocument(file: File): Promise<ApiDocument> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetchWithRetry(`${API_BASE_URL}/api/v1/documents/upload`, {
    method: 'POST',
    body: formData,
  });

  return res.json();
}

export async function deleteDocument(documentId: string): Promise<void> {
  const res = await fetchWithRetry(`${API_BASE_URL}/api/v1/documents/${documentId}`, {
    method: 'DELETE',
    headers: {
      accept: 'application/json',
    },
  });

  // No need to return anything for delete
  await res.text();
}


