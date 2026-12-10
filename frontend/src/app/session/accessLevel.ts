// Display only: shown in the user card until the backend sends a real
// access level. Never use it to decide what a user may do.

// TODO(access-level): remove when backend /User/Me returns `accessLevel`
export const MOCK_ACCESS_LEVEL = "Level 1 · Developer";
