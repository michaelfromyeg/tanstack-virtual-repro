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

After step 3 (Delete A), you'll see something like:

```
[BUG] _measureElement called on DISCONNECTED node (data-index=0)
  → measurementsCache[0] now points to key="item-b" (a different, live item!)
  → prevNode !== node is true, so the elementsCache swap WILL execute
  → this will unobserve the REAL element for "item-b" and observe this dead node instead
  [measurementsCache dump] [{index: 0, key: "item-b", size: 35}, {index: 1, key: "item-c", size: 35}]
  [elementsCache dump] [{key: "item-b", isConnected: true, dataIndex: "0"}, {key: "item-c", isConnected: true, dataIndex: "1"}]
  [dead node] {dataIndex: "0", isConnected: false, outerHTML: "<div data-index=\"0\" ...>"}
  [prevNode for "item-b"] {isConnected: true, dataIndex: "0", outerHTML: "<div data-index=\"0\" ...>"}
[_measureElement] element swap for key="item-b" (prevNode.isConnected=true, newNode.isConnected=false)
[BUG] skipping resizeItem — node is disconnected — but elementsCache is already corrupted!
  [elementsCache AFTER corruption] [{key: "item-b", isConnected: false, dataIndex: "0"}, ...]
```

Key things to observe in the cache dumps:
- `measurementsCache[0]` is B's entry (B shifted to index 0 after A was deleted)
- `elementsCache` maps `"item-b"` → a **connected** div *before* the swap
- The dead node (A's old div) has `data-index=0` which collides with B's new index
- `prevNode` for `"item-b"` is B's **real, connected** div — about to be unobserved
- After the swap, `elementsCache` maps `"item-b"` → A's **disconnected** div

After step 4 (Expand B), no `[_measureElement]` log appears for B — the observer is dead.

## Root Cause

See the [root cause analysis](../README.md) in the root README.

In `Virtualizer._measureElement`, the `elementsCache` swap (which re-assigns the ResizeObserver) runs before checking `node.isConnected`. A disconnected node's stale `data-index` can collide with a live element's new index after items shift, causing the observer to be swapped from the live element to the dead one.
