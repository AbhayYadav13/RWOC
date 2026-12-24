# Admin Dashboard Modularization & Performance Optimization

> **Last Updated:** 2026-02-08  
> **Status:** Planning Phase  
> **Estimated Timeline:** 6-8 weeks

## Overview

Transform the admin dashboard from monolithic pages into a modular, performant codebase using Zustand state management and React best practices.

---

## Current State

| File | Lines | Size | Priority |
|------|-------|------|----------|
| `pages/Events.jsx` | 1,023 | 39KB | 🔴 Critical |
| `pages/Admin.jsx` | 1,004 | 37KB | 🔴 Critical |
| `pages/Settings.jsx` | ~600 | 25KB | 🟡 High |
| `pages/Teams.jsx` | ~600 | 25KB | 🟡 High |
| `pages/Admins.jsx` | ~550 | 24KB | 🟡 High |
| `pages/Issues/` | 60 | 2KB | ✅ Done (reference pattern) |

### Current State Management
- **3 Context Providers:** `AuthContext`, `EventContext`, `ToastContext`
- **1 Zustand Store:** `useIssuesStore` (well-structured, 532 lines)

---

## Phase 1: Foundation (Week 1-2)

### 1.1 Bundle Analysis Setup
```bash
npm install -D rollup-plugin-visualizer
```

Update `vite.config.js`:
```javascript
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    visualizer({ filename: 'dist/stats.html', gzipSize: true })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          ui: ['lucide-react', 'motion'],
          state: ['zustand'],
        }
      }
    }
  }
});
```

### 1.2 Zustand Store Creation

Create new stores in `src/store/`:

| Store | Migrates From | Key State |
|-------|--------------|-----------|
| `useAuthStore.js` | `AuthContext` | admin, token, permissions |
| `useEventStore.js` | `EventContext` | events, selectedEvent, CRUD |
| `useUIStore.js` | New | theme, sidebar, modals |
| `useToastStore.js` | `ToastContext` | toast queue, auto-dismiss |

**Store Pattern:**
```javascript
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export const useAuthStore = create(
  devtools(
    persist(
      (set, get) => ({
        admin: null,
        token: null,
        loading: true,
        
        login: async (email, password) => {
          set({ loading: true });
          try {
            const response = await adminApi.login(email, password);
            set({ admin: response.admin, token: response.token, loading: false });
            return { success: true };
          } catch (error) {
            set({ loading: false });
            return { success: false, error: error.message };
          }
        },
        
        logout: () => set({ admin: null, token: null }),
      }),
      { name: 'auth-storage', partialize: (state) => ({ token: state.token }) }
    ),
    { name: 'AuthStore' }
  )
);

// Fine-grained selector usage
const username = useAuthStore(state => state.admin?.name);
```

---

## Phase 2: Component Modularization (Week 2-4)

### 2.1 Target Structure (Reference: Issues Page)

```
src/pages/[Feature]/
├── index.jsx              # Orchestrator (minimal, ~60 lines)
├── components/
│   ├── [Feature]Header.jsx
│   ├── [Feature]Filters.jsx
│   ├── [Feature]Table.jsx
│   └── modals/
│       ├── Create[Feature]Modal.jsx
│       ├── Edit[Feature]Modal.jsx
│       └── Delete[Feature]Modal.jsx
└── hooks/
    └── use[Feature]Actions.js  # Optional: complex logic
```

### 2.2 Events Page Modularization

**Before:** `pages/Events.jsx` (1,023 lines)  
**After:**
```
pages/Events/
├── index.jsx
├── components/
│   ├── EventHeader.jsx
│   ├── EventFilters.jsx
│   ├── EventTable.jsx
│   └── modals/
│       ├── CreateEventModal.jsx
│       ├── EditEventModal.jsx
│       ├── DeleteEventModal.jsx
│       └── CopyEventModal.jsx
```

### 2.3 Admin Page Modularization

**Before:** `pages/Admin.jsx` (1,004 lines)  
**After:**
```
pages/AdminDashboard/
├── index.jsx
├── components/
│   ├── QuizSection/
│   │   ├── QuizList.jsx
│   │   └── QuizForm.jsx
│   ├── TeamSection/
│   │   └── TeamOverview.jsx
│   └── StatsSection/
│       └── DashboardStats.jsx
```

---

## Phase 3: Code Splitting (Week 4-5)

### 3.1 Route-Level Lazy Loading
All heavy routes should use `React.lazy()`:
```javascript
const Events = lazy(() => import('./pages/Events'));
const Settings = lazy(() => import('./pages/Settings'));
```

### 3.2 Component-Level Lazy Loading
Lazy load modals and heavy components:
```javascript
const CreateEventModal = lazy(() => import('./components/modals/CreateEventModal'));
```

### 3.3 Add Error Boundaries
```javascript
<Suspense fallback={<PageLoader />}>
  <ErrorBoundary fallback={<ErrorFallback />}>
    <Routes>...</Routes>
  </ErrorBoundary>
</Suspense>
```

---

## Phase 4: Performance Optimization (Week 5-6)

### 4.1 Memoization Checklist
- [ ] Wrap expensive pure components with `React.memo()`
- [ ] Use `useMemo()` for sorted/filtered data
- [ ] Use `useCallback()` for stable event handlers
- [ ] Use fine-grained Zustand selectors

### 4.2 Virtualization
For tables with 100+ rows, implement virtualization:
```bash
npm install @tanstack/react-virtual
```

### 4.3 Debouncing
Debounce search inputs:
```javascript
const debouncedSearch = useMemo(
  () => debounce((value) => setSearchTerm(value), 300),
  []
);
```

---

## Phase 5: Documentation (Week 6-8)

- [ ] Document new file structure in README
- [ ] Add JSDoc comments to stores and hooks
- [ ] Create component usage examples
- [ ] Update onboarding documentation

---

## Task Assignment

### Priority 1 (Critical Path)
| Task | Assignee | Est. Hours |
|------|----------|------------|
| Bundle analyzer setup | | 2h |
| `useAuthStore` creation | | 4h |
| `useEventStore` creation | | 4h |
| Events page modularization | | 8h |

### Priority 2 (High Impact)
| Task | Assignee | Est. Hours |
|------|----------|------------|
| `useUIStore` creation | | 3h |
| `useToastStore` creation | | 3h |
| Admin page modularization | | 8h |
| Settings page modularization | | 6h |

### Priority 3 (Optimization)
| Task | Assignee | Est. Hours |
|------|----------|------------|
| Teams page modularization | | 6h |
| Admins page modularization | | 6h |
| Virtualization implementation | | 4h |
| Final optimization pass | | 4h |

---

## Success Metrics

| Metric | Current | Target |
|--------|---------|--------|
| Bundle Size (main) | TBD | -30% |
| First Contentful Paint | TBD | < 1.5s |
| Time to Interactive | TBD | < 3.5s |
| Unnecessary Re-renders | TBD | -60% |

---

## Best Practices

### Do's ✅
- Use shallow equality for Zustand selectors
- Keep stores focused and domain-specific
- Use TypeScript types for stores (future)
- Lazy load components that aren't immediately visible
- Profile before and after changes

### Don'ts ❌
- Don't create one giant Zustand store
- Don't select entire store when you need one field
- Don't lazy load components that appear immediately
- Don't over-memoize without profiling first
- Don't forget error boundaries around lazy components

---

## Getting Started

1. Clone the repo and checkout a new branch:
   ```bash
   git checkout -b feature/modularization-phase1
   ```

2. Install bundle analyzer:
   ```bash
   npm install -D rollup-plugin-visualizer
   ```

3. Run baseline analysis:
   ```bash
   npm run build
   # Open dist/stats.html
   ```

4. Pick a task from the assignment table and update this doc with your name.

---

## Questions / Decisions Needed

- [ ] Should we maintain backward compatibility with existing Context hooks during migration?
- [ ] Should we add test infrastructure (Vitest) before major refactoring?
- [ ] What's the priority order for pages after Events?

---

## References

- [Zustand Documentation](https://github.com/pmndrs/zustand)
- [React Lazy Loading](https://react.dev/reference/react/lazy)
- [Vite Code Splitting](https://vitejs.dev/guide/build.html#chunking-strategy)
- Current reference implementation: `src/pages/Issues/`
