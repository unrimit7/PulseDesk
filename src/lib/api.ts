export const APIRoute = (path: string) => import.meta.env.BASE_URL + 'api/' + path.replace(/^\/+/, '')
export const api = (path: string, init?: RequestInit) => fetch(APIRoute(path), init)
