/** Builds a link that works both at a domain root and under a GitHub Pages repository path. */
export const url = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
