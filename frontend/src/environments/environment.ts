export const environment = {
  production: true,
  supabaseUrl: 'https://veelrxhltxgdbhytjpcu.supabase.co',
  supabaseKey:
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZlZWxyeGhsdHhnZGJoeXRqcGN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNzY1ODMsImV4cCI6MjA4NTc1MjU4M30.Z5ropjAauf4R0yyLkzPaSisz1r-KY9cvlO0eGfZxGxY',
  storageImagesBucket: 'images',
  storageDocumentsBucket: 'documents',
  siteUrl: 'https://stevsant.vercel.app',
  /** Default link-preview image. Rename the file when it changes: images are cached for a year. */
  socialImagePath: '/og-image-v1.png',
  /** Image resizing endpoint, configured under "images" in vercel.json. Empty serves originals. */
  imageOptimizerPath: '/_vercel/image',
};
