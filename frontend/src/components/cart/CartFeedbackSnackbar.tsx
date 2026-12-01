import { Alert, Button, Snackbar, Stack } from '@mui/material';
import { useCart } from '../../hooks/useCart';
import { useIsMobile } from '../../hooks/useIsMobile';

export const CartFeedbackSnackbar = () => {
  const { feedback, isOpen, openCart, dismissFeedback, undoFeedback } = useCart();
  const isMobile = useIsMobile();

  if (!feedback || (isMobile && !feedback.undoItems)) {
    return null;
  }

  const hasUndo = Boolean(feedback.undoItems);

  const handleViewCart = () => {
    dismissFeedback();
    openCart();
  };

  return (
    <Snackbar
      key={feedback.id}
      open
      autoHideDuration={hasUndo ? 4000 : 2500}
      onClose={(_, reason) => {
        if (reason === 'clickaway') return;
        dismissFeedback();
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      sx={{ bottom: { xs: 84, md: 24 } }}
    >
      <Alert
        severity={feedback.severity}
        variant="filled"
        onClose={dismissFeedback}
        sx={{ alignItems: 'center' }}
        action={
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            {hasUndo && (
              <Button
                color="inherit"
                size="small"
                onClick={undoFeedback}
                sx={{ fontWeight: 700, px: 1 }}
              >
                Desfazer
              </Button>
            )}
            {feedback.showViewCart && !isOpen && (
              <Button
                color="inherit"
                size="small"
                onClick={handleViewCart}
                sx={{ fontWeight: 700, px: 1 }}
              >
                Ver carrinho
              </Button>
            )}
          </Stack>
        }
      >
        {feedback.message}
      </Alert>
    </Snackbar>
  );
};
