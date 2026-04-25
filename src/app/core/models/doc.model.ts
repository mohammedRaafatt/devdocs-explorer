export interface DocSection {
  id: string;
  title: string;
  icon?: string;
  children?: DocSection[];
  content?: string;
  type?: 'category' | 'page' | 'api';
}

export interface SearchResult {
  id: string;
  title: string;
  excerpt: string;
  section: string;
  breadcrumb: string[];
  type: 'doc' | 'api';
  highlight?: string;
}

export interface ApiEndpoint {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  summary: string;
  description: string;
  parameters?: ApiParameter[];
  requestBody?: any;
  responses?: ApiResponse[];
}

export interface ApiParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'body';
  type: string;
  required: boolean;
  description: string;
}

export interface ApiResponse {
  status: number;
  description: string;
  example?: string;
}

export interface FavoriteItem {
  id: string;
  title: string;
  section: string;
  url: string;
  savedAt: Date;
  type: 'doc' | 'api';
}

export interface TocItem {
  id: string;
  title: string;
  level: number;
  active?: boolean;
}
