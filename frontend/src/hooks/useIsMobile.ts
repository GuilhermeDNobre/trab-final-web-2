import { useMediaQuery, useTheme } from '@mui/material';

export const useIsMobile = (): boolean => {
  const theme = useTheme();
  // noSsr gives the right answer on the first render, before any redirect decision
  return useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
};
