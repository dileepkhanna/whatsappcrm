// The admin page APIs report failures as HTTP 200 with { success: false, msg }.
// Turn those into thrown errors so react-query's onError runs instead of onSuccess.
export const ensureOk = <T extends { data?: any }>(res: T): T => {
  if (res?.data && res.data.success === false) {
    throw new Error(res.data.msg || 'Request failed');
  }
  return res;
};

export const errMsg = (err: any, fallback: string): string =>
  err?.response?.data?.msg || err?.message || fallback;

// Public URL where a page is shown on the website.
export const publicPageUrl = (slug: string): string => {
  if (slug === 'privacy-policy' || slug === 'terms-and-conditions') return `/${slug}`;
  return `/page/${slug}`;
};
