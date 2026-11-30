export type DocCategory =
  | 'Orientation'
  | 'Platform Architecture'
  | 'Hardware & Labs'
  | 'OS & Networking'
  | 'Learning & Extensibility';

export type DocSlug =
  | 'getting-started'
  | 'architecture'
  | 'simulation-engine'
  | 'device-profiles'
  | 'labs'
  | 'virtual-os'
  | 'network-lab'
  | 'academy'
  | 'module-development';

export type DocBlock =
  | {
      type: 'prose';
      paragraphs: string[];
    }
  | {
      type: 'list';
      ordered?: boolean;
      items: Array<{ label?: string; text: string }>;
    }
  | {
      type: 'code';
      caption?: string;
      language: string;
      code: string;
    }
  | {
      type: 'table';
      caption?: string;
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'callout';
      tone: 'safety' | 'provisional' | 'note';
      title: string;
      text: string;
    };

export interface DocSection {
  id: string;
  heading: string;
  blocks: DocBlock[];
}

export interface DocArticle {
  slug: DocSlug;
  href: `/docs/${DocSlug}`;
  title: string;
  shortTitle: string;
  category: DocCategory;
  description: string;
  keywords: string[];
  sections: DocSection[];
  relatedRoutes: Array<{ label: string; href: string }>;
}
