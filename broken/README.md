# TanStack Virtual v3.13.0 — ResizeObserver Bug (BROKEN)

This demonstrates the bug **without** the fix applied.

## Setup

```bash
npm install
npm run dev
```

## Reproduction

1. **Expand A** — A's row grows. `totalSize` updates. Works fine.
2. **Collapse A** — A shrinks back. Works fine.
3. **Delete A** — A is removed. B shifts from index 1 to index 0.
4. **Expand B** — B's row should grow, but `totalSize` stays at ~36px. **BUG.** B's blue expanded content overlaps C's yellow row.

Click "Reset" to restore and try again.

## What the logs show

A diagnostic-only patch (`patches/@tanstack+virtual-core+3.13.0.patch`) adds logging inside `_measureElement` without changing the buggy control flow.

After step 3 (Delete A), you'll see:

```
[BUG] _measureElement called on DISCONNECTED node (data-index=0)
  → measurementsCache[0] now points to key="item-b" (a different, live item!)
  → prevNode !== node is true, so the elementsCache swap WILL execute
  → this will unobserve the REAL element for "item-b" and observe this dead node instead
[_measureElement] element swap for key="item-b" (prevNode.isConnected=true, newNode.isConnected=false)
[BUG] skipping resizeItem — node is disconnected — but elementsCache is already corrupted!
```

The dead A div (`data-index=0`) is misidentified as B (which just shifted to index 0). The virtualizer unobserves B's real div and observes A's dead div instead. After this, B's ResizeObserver is permanently lost.

After step 4 (Expand B), no `[_measureElement]` log appears for B — the observer is dead.

## Root Cause

See the [root cause analysis](../README.md) in the root README.

In `Virtualizer._measureElement`, the `elementsCache` swap (which re-assigns the ResizeObserver) runs before checking `node.isConnected`. A disconnected node's stale `data-index` can collide with a live element's new index after items shift, causing the observer to be swapped from the live element to the dead one.
