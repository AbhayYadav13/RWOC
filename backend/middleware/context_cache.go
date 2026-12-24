package middleware

import (
	"context"
	"net/http"
	"sync"
)

// contextKey is a custom type for context keys to avoid collisions
type contextKey string

const requestCacheKey contextKey = "requestCache"

// RequestCache provides request-scoped caching to avoid duplicate database
// fetches within a single HTTP request. The cache is automatically garbage
// collected when the request completes.
type RequestCache struct {
	data sync.Map
}

// RequestCacheMiddleware attaches a request-scoped cache to the context.
// Use GetFromCache and SetInCache to interact with the cache.
func RequestCacheMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		cache := &RequestCache{}
		ctx := context.WithValue(r.Context(), requestCacheKey, cache)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// getRequestCache retrieves the request cache from context
func getRequestCache(ctx context.Context) *RequestCache {
	if cache, ok := ctx.Value(requestCacheKey).(*RequestCache); ok {
		return cache
	}
	return nil
}

// GetFromCache retrieves a value from the request-scoped cache.
// Returns the value and true if found, or zero value and false if not found.
// Thread-safe for concurrent access within the same request.
//
// Example usage:
//
//	if event, ok := GetFromCache[*models.Event](ctx, "event:"+eventID.Hex()); ok {
//	    return event, nil
//	}
func GetFromCache[T any](ctx context.Context, key string) (T, bool) {
	var zero T
	cache := getRequestCache(ctx)
	if cache == nil {
		return zero, false
	}

	if val, ok := cache.data.Load(key); ok {
		if typed, ok := val.(T); ok {
			return typed, true
		}
	}
	return zero, false
}

// SetInCache stores a value in the request-scoped cache.
// Thread-safe for concurrent access within the same request.
//
// Example usage:
//
//	SetInCache(ctx, "event:"+eventID.Hex(), event)
func SetInCache[T any](ctx context.Context, key string, value T) {
	cache := getRequestCache(ctx)
	if cache == nil {
		return
	}
	cache.data.Store(key, value)
}

// GetOrFetch is a convenience function that checks the cache first,
// and if not found, calls the fetch function and caches the result.
// This is the recommended way to use request-scoped caching.
//
// Example usage:
//
//	event, err := GetOrFetch(ctx, "event:"+eventID.Hex(), func() (*models.Event, error) {
//	    return models.GetEvent(ctx, eventID)
//	})
func GetOrFetch[T any](ctx context.Context, key string, fetch func() (T, error)) (T, error) {
	// Check cache first
	if cached, ok := GetFromCache[T](ctx, key); ok {
		return cached, nil
	}

	// Fetch from source
	value, err := fetch()
	if err != nil {
		var zero T
		return zero, err
	}

	// Store in cache for subsequent calls in this request
	SetInCache(ctx, key, value)
	return value, nil
}
