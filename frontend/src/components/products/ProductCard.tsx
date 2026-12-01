import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import RemoveIcon from '@mui/icons-material/Remove';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import fallbackImage from '../../assets/images/pexels-thu-huynh-639083784-17541188 1.png';
import { CATEGORIES } from '../../constants/categories';
import type { Product } from '../../types/Product';
import { formatPriceBRL } from '../../utils/products';
import { ProductImageCredit } from './ProductImageCredit';

interface ProductCardProps {
  product: Product;
  quantity?: number;
  onAddToCart?: (product: Product) => void;
  onUpdateQuantity?: (productId: string, quantity: number) => void;
}

const getCategoryLabel = (categoryId: Product['category']): string =>
  CATEGORIES.find((cat) => cat.id === categoryId)?.label ?? categoryId;

export const ProductCard = ({
  product,
  quantity = 0,
  onAddToCart,
  onUpdateQuantity,
}: ProductCardProps) => {
  const inCart = quantity > 0;

  return (
    <Card
      elevation={1}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 2.5,
        border: 1,
        borderColor: 'divider',
        transition: 'box-shadow 0.2s ease',
        '&:hover': {
          boxShadow: 3,
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          bgcolor: product.imageUrl ? 'grey.100' : 'transparent',
        }}
      >
        <CardMedia
          component="img"
          height={180}
          image={product.imageUrl || fallbackImage}
          alt={product.name}
          onError={({ currentTarget }) => {
            if (currentTarget.getAttribute('src') !== fallbackImage) {
              currentTarget.src = fallbackImage;
            }
          }}
          sx={{
            objectFit: product.imageUrl ? 'contain' : 'cover',
            p: product.imageUrl ? 1 : 0,
          }}
        />
        {inCart && (
          <Chip
            size="small"
            color="primary"
            label={`${quantity} no carrinho`}
            sx={{
              position: 'absolute',
              top: 10,
              right: 10,
              fontWeight: 700,
              boxShadow: 1,
            }}
          />
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1, pb: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}
        >
          {getCategoryLabel(product.category)}
        </Typography>

        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 600,
            mb: 0.5,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            minHeight: 42,
          }}
        >
          {product.name}
        </Typography>

        {product.description && (
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ display: 'block', mb: 1 }}
          >
            {product.description}
          </Typography>
        )}

        <Box sx={{ mt: 'auto', pt: 0.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.primary' }}>
            {formatPriceBRL(product.price)}
          </Typography>
          {product.imageUrl && <ProductImageCredit imageUrl={product.imageUrl} />}
        </Box>
      </CardContent>

      <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
        {inCart ? (
          <Stack
            direction="row"
            sx={{
              width: '100%',
              minHeight: 36,
              alignItems: 'center',
              justifyContent: 'space-between',
              border: 1,
              borderColor: 'primary.main',
              borderRadius: 1.5,
              px: 0.5,
            }}
          >
            <IconButton
              size="small"
              color={quantity === 1 ? 'error' : 'primary'}
              aria-label={
                quantity === 1
                  ? `Remover ${product.name} do carrinho`
                  : `Diminuir quantidade de ${product.name}`
              }
              onClick={() => onUpdateQuantity?.(product._id, quantity - 1)}
            >
              {quantity === 1 ? (
                <DeleteIcon fontSize="small" />
              ) : (
                <RemoveIcon fontSize="small" />
              )}
            </IconButton>

            <Typography
              variant="body2"
              aria-label={`Quantidade de ${product.name} no carrinho`}
              sx={{ fontWeight: 700, minWidth: 28, textAlign: 'center' }}
            >
              {quantity}
            </Typography>

            <IconButton
              size="small"
              color="primary"
              aria-label={`Adicionar mais ${product.name}`}
              onClick={() => onAddToCart?.(product)}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Stack>
        ) : (
          <Button
            variant="contained"
            fullWidth
            size="small"
            startIcon={<ShoppingCartOutlinedIcon />}
            onClick={() => onAddToCart?.(product)}
            sx={{ borderRadius: 1.5, minHeight: 36 }}
          >
            Adicionar
          </Button>
        )}
      </CardActions>
    </Card>
  );
};
