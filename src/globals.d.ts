declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

/** Sheets imported for their rules only (shared/chart-sheet.css). */
declare module '*.css';

declare module '*?raw' {
  const content: string;
  export default content;
}

declare module '*.svg' {
  const url: string;
  export default url;
}
