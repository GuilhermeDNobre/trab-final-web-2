import { Box } from '@mui/material';
import { Navbar } from './Navbar';
import { TopInfoBar } from './TopInfoBar';

export const StoreHeader = () => (
  <>
    <TopInfoBar />
    <Box
      component="header"
      sx={{
        position: { md: 'sticky' },
        top: 0,
        zIndex: 'appBar',
      }}
    >
      <Navbar />
    </Box>
  </>
);
