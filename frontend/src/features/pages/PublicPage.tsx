import { useEffect, useMemo } from 'react';
import { Box, Container, Link, Paper, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';

interface PageRow {
  id: number;
  title: string;
  slug: string;
  image?: string | null;
  content?: string | null;
}

// Page content is admin-authored HTML. Strip active content anyway so a pasted
// snippet can't run scripts on the public site.
const sanitizeHtml = (html: string): string => {
  if (typeof window === 'undefined' || !html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script, iframe, object, embed, link, meta, base, form').forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'src' || name === 'xlink:href') && value.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  });
  return doc.body.innerHTML;
};

const imageUrl = (image?: string | null) => {
  if (!image) return '';
  return image.startsWith('http') ? image : `/media/${image}`;
};

/**
 * Public view of a page managed in Admin → Manage Pages.
 * Used for /privacy-policy, /terms-and-conditions and /page/:slug.
 */
const PublicPage = ({ fixedSlug }: { fixedSlug?: string }) => {
  const params = useParams();
  const slug = fixedSlug || params.slug || '';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-page', slug],
    enabled: !!slug,
    queryFn: async () => {
      const res = await client.post('/api/admin/get_page_slug', { slug });
      return res.data?.page ? (res.data.data as PageRow) : null;
    },
  });

  const html = useMemo(() => sanitizeHtml(data?.content || ''), [data?.content]);

  useEffect(() => {
    if (data?.title) document.title = data.title;
  }, [data?.title]);

  if (isLoading) return <PageLoader subtitle="Loading…" />;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: { xs: 3, md: 6 } }}>
      <Container maxWidth="md">
        <Link component={RouterLink} to="/" underline="hover" sx={{ fontSize: 14 }}>
          ← Home
        </Link>

        <Paper elevation={0} sx={{ mt: 2, p: { xs: 2.5, md: 5 }, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          {isError || !data ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="h5" fontWeight={700} gutterBottom>
                Page not found
              </Typography>
              <Typography color="text.secondary">This page doesn't exist or hasn't been published yet.</Typography>
            </Box>
          ) : (
            <>
              <Typography component="h1" variant="h4" fontWeight={700} sx={{ mb: 3 }}>
                {data.title}
              </Typography>
              {data.image && (
                <Box
                  component="img"
                  src={imageUrl(data.image)}
                  alt={data.title}
                  sx={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 2, mb: 3 }}
                />
              )}
              <Box
                sx={{
                  lineHeight: 1.75,
                  fontSize: 16,
                  wordBreak: 'break-word',
                  '& h1, & h2, & h3': { mt: 3, mb: 1.5, lineHeight: 1.3 },
                  '& p': { my: 1.5 },
                  '& ul, & ol': { pl: 3 },
                  '& img': { maxWidth: '100%' },
                  '& a': { color: 'primary.main' },
                  whiteSpace: html.includes('<') ? 'normal' : 'pre-wrap',
                }}
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </>
          )}
        </Paper>
      </Container>
    </Box>
  );
};

export default PublicPage;
