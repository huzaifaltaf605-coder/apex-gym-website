import heroFallback from '../pages/public/login-bg.jpg';

// Picks up every image placed in src/landing/images/ automatically.
// A missing image never breaks the build; the page shows a placeholder instead.
const files = import.meta.glob('./images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
});

const map = {};
Object.entries(files).forEach(([path, url]) => {
  const name = path.split('/').pop().replace(/\.[^.]+$/, '');
  map[name] = url;
});

export const getImage = (name) => map[name] || (name === 'hero' ? heroFallback : null);