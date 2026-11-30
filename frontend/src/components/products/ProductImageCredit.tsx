import { Link, Typography } from '@mui/material';

const SOURCE = 'https://world.openfoodfacts.org';

export const ProductImageCredit = ({ imageUrl }: { imageUrl?: string }) => {
  let sourceUrl = SOURCE;
  if (imageUrl) {
    const match = imageUrl.match(/^https:\/\/images\.openfoodfacts\.org\/images\/products\/((?:\d+\/)+)[^/]+\.jpg$/i);
    if (!match) return null;
    sourceUrl = `${SOURCE}/product/${match[1].replaceAll('/', '')}`;
  }

  return (
    <Typography component="div" variant="caption" color="text.secondary">
      Foto:{' '}
      <Link href={sourceUrl} target="_blank" rel="noopener noreferrer">
        Open Food Facts
      </Link>{' · '}
      <Link
        href="https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br"
        target="_blank"
        rel="noopener noreferrer"
      >
        CC BY-SA 3.0
      </Link>
    </Typography>
  );
};
