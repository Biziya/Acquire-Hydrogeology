import { test } from "node:test";
import assert from "node:assert/strict";

import { folderClickAction } from "./folderBehaviour.ts";

test("on an open rail, clicking a closed folder opens it", () => {
  assert.deepEqual(
    folderClickAction({ sidebarCollapsed: false, isOpen: false }),
    { expandRail: false, toggleFolder: true },
  );
});

test("on an open rail, clicking an open folder closes it", () => {
  assert.deepEqual(folderClickAction({ sidebarCollapsed: false, isOpen: true }), {
    expandRail: false,
    toggleFolder: true,
  });
});

test("on a collapsed rail, clicking a closed folder opens both", () => {
  /*
   * Collapsed there is no room for children, so the rail has to open
   * too or the click shows nothing.
   */
  assert.deepEqual(folderClickAction({ sidebarCollapsed: true, isOpen: false }), {
    expandRail: true,
    toggleFolder: true,
  });
});

test("on a collapsed rail, an already-open folder is left open", () => {
  /*
   * The case worth care. Toggling here would close the very group the
   * user asked to see, and the click would look like it had done
   * nothing but widen the rail.
   */
  assert.deepEqual(folderClickAction({ sidebarCollapsed: true, isOpen: true }), {
    expandRail: true,
    toggleFolder: false,
  });
});

test("the rail is never collapsed by clicking a folder", () => {
  // A folder opens the rail or leaves it alone; it never shuts it.
  for (const sidebarCollapsed of [true, false]) {
    for (const isOpen of [true, false]) {
      const action = folderClickAction({ sidebarCollapsed, isOpen });

      assert.equal(action.expandRail, sidebarCollapsed);
    }
  }
});
