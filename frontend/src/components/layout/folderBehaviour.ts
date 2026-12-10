// src/components/layout/folderBehaviour.ts
//
// What clicking a folder header in the sidebar should do.
//
// Four cases, and only two of them are obvious, so the decision is
// pulled out here where it can be unit tested - the rail itself is a
// .tsx component and cannot be mounted under `node --test`.

export type FolderClick = {
  /** Whether the rail is collapsed to its 72px icon width. */
  sidebarCollapsed: boolean;
  /** Whether this folder is currently open. */
  isOpen: boolean;
};

export type FolderAction = {
  /** Open the rail out to full width. */
  expandRail: boolean;
  /** Flip this folder between open and closed. */
  toggleFolder: boolean;
};

/**
 * Collapsed to icons there is no room for a second level, so a folder's
 * children are hidden however open it is. Clicking a folder there has
 * to open the rail first, or every page inside a folder - General Info
 * included - would be unreachable from a collapsed rail.
 *
 * The case worth care is collapsed-and-already-open: the rail opens
 * and the folder must STAY open. Toggling as well would close the
 * group the user just asked to see, so the click would look like it
 * had done nothing but widen the rail.
 */
export function folderClickAction({
  sidebarCollapsed,
  isOpen,
}: FolderClick): FolderAction {
  if (sidebarCollapsed) {
    return { expandRail: true, toggleFolder: !isOpen };
  }

  return { expandRail: false, toggleFolder: true };
}
