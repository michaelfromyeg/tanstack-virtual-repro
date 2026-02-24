# TanStack Virtual v3.13.0 — ResizeObserver Bug (FIXED)

This demonstrates the bug **with** the fix applied via `patch-package`.

## Setup

```bash
npm install    # patch-package runs automatically via postinstall
npm run dev
```

## Reproduction (now works correctly)

1. **Expand A** — A's row grows. `totalSize` updates.
2. **Collapse A** — A shrinks back.
3. **Delete A** — A is removed. B shifts from index 1 to index 0.
4. **Expand B** — B's row grows. `totalSize` updates correctly. C is pushed down. **FIXED.**

## What the logs show

After step 3 (Delete A), you'll see:

```
[FIX] _measureElement: BLOCKED disconnected node (data-index=0, height=0)
```

The fix rejects the dead node before it can corrupt the `elementsCache`. B's real div remains observed.

After step 4 (Expand B):

```
[_measureElement] index=0 key=item-b size=196
```

B's expansion is measured correctly, `totalSize` updates, and C moves down.

## The Fix

The patch is in `patches/@tanstack+virtual-core+3.13.0.patch`. It adds a `node.isConnected` check at the top of `_measureElement`, before the `elementsCache` swap:

```js
if (!node.isConnected) {
  this.observer.unobserve(node);
  return;
}
```

This prevents disconnected (dead) DOM elements from hijacking live elements' ResizeObserver subscriptions.
