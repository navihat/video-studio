// The project the workflow steps work on. The URL's ?project= wins; this remembers it between pages.
const KEY = "project.current";

export const getCurrentProject = () => localStorage.getItem(KEY);
export const setCurrentProject = (id) => localStorage.setItem(KEY, id);
export const clearCurrentProject = () => localStorage.removeItem(KEY);
