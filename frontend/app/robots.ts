import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard/',
        '/quiz/',
        '/result/',
        '/events/*/dashboard',
        '/events/*/quizzes',
        '/events/*/issues',
        '/events/*/submissions',
        '/events/*/profile',
        '/events/*/login',
        '/events/*/register',
      ],
    },
    sitemap: 'https://events.mmmut.xyz/sitemap.xml',
  };
}
