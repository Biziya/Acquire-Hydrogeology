import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

/**
 * Keeps the hole in the address bar and the hole on the page in step.
 *
 * All four instruction pages take a `:holeId` in their route and then
 * ignored it completely, rendering whatever hole was applied in
 * sessionStorage instead. Opening
 * /drilling-instruction/OTHER_HOLE while TEST_HOLE was applied showed
 * TEST_HOLE's data under OTHER_HOLE's URL, so a copied link sent a
 * colleague to a sheet that disagreed with its own address
 * (TC-DRIL-110, TC-REAM-110, TC-TUB-110, TC-COM-111).
 *
 * The applied hole wins, because it is what the rest of the app —
 * reference data, the store, every sibling page — is already using, and
 * silently re-applying a hole from a URL would be a bigger surprise
 * than correcting the URL. The address is rewritten to match, with
 * `replace` so the mismatched URL does not sit in the back history.
 *
 * Returns the mismatch so the page can mention it if it wants to.
 */
export function useHoleIdInUrl(
  appliedHoleId: string | null | undefined,
  routePrefix: string,
) {
  const { holeId: holeIdInUrl } = useParams<{ holeId: string }>();
  const navigate = useNavigate();

  const hasMismatch =
    Boolean(appliedHoleId) &&
    Boolean(holeIdInUrl) &&
    holeIdInUrl !== appliedHoleId;

  useEffect(() => {
    if (!appliedHoleId) return;

    // Covers both a different hole and a route opened with no hole in
    // it at all, so the address always names what is on screen.
    if (holeIdInUrl === appliedHoleId) return;

    navigate(`/${routePrefix}/${encodeURIComponent(appliedHoleId)}`, {
      replace: true,
    });
  }, [appliedHoleId, holeIdInUrl, routePrefix, navigate]);

  return {
    holeIdInUrl: holeIdInUrl ?? null,
    hasMismatch,
  };
}
