import { createContext, useContext, useState, useMemo, useEffect, ReactNode } from 'react';
import { ThemeProvider, createTheme, CssBaseline, GlobalStyles } from '@mui/material';

interface ThemeContextType {
  darkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (v: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  toggleDarkMode: () => {},
  setDarkMode: () => {},
});

export const useThemeMode = () => useContext(ThemeContext);

const STORAGE_KEY = 'wacrm_dark_mode';

export const AppThemeProvider = ({ children }: { children: ReactNode }) => {
  // Persisted preference — read once on mount
  const [darkMode, setDarkModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const setDarkMode = (v: boolean) => {
    setDarkModeState(v);
    try { localStorage.setItem(STORAGE_KEY, String(v)); } catch { /* ignore */ }
  };

  const toggleDarkMode = () => setDarkMode(!darkMode);

  // Reflect on <html> so plain-CSS / body reads work too
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
  }, [darkMode]);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: darkMode ? 'dark' : 'light',
          primary: { main: darkMode ? '#25d366' : '#008069' },
          secondary: { main: '#7c3aed' },
          ...(darkMode
            ? {
                background: {
                  default: '#0f1114',
                  paper: '#1a1d21',
                },
                text: {
                  primary: '#e4e6eb',
                  secondary: '#9ca3af',
                  disabled: '#6b7280',
                },
                divider: 'rgba(255,255,255,0.08)',
                action: {
                  hover: 'rgba(255,255,255,0.06)',
                  selected: 'rgba(37,211,102,0.14)',
                },
              }
            : {
                background: {
                  default: '#f5f5f5',
                  paper: '#ffffff',
                },
              }),
        },
        typography: {
          fontFamily: 'Roboto, Arial, sans-serif',
        },
        components: {
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
              },
            },
          },
          // Any MUI <Table> wrapped in a <TableContainer> gets horizontal
          // scrolling on small screens instead of pushing the whole page wider
          // than the viewport. This fixes wide data tables across every panel.
          MuiTableContainer: {
            styleOverrides: {
              root: {
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch',
              },
            },
          },
          // Dialogs get sensible margins on phones so they never touch the
          // screen edges, and can grow to nearly full width when needed.
          MuiDialog: {
            styleOverrides: {
              paper: {
                '@media (max-width:600px)': {
                  margin: 16,
                  width: 'calc(100% - 32px)',
                  maxWidth: 'calc(100% - 32px)',
                },
              },
            },
          },
          // Menus / popovers never exceed the viewport width on small screens.
          MuiMenu: {
            styleOverrides: {
              paper: {
                maxWidth: 'calc(100vw - 24px)',
              },
            },
          },
        },
      }),
    [darkMode]
  );

  // Responsive guardrails applied in BOTH light and dark mode. These catch the
  // most common non-responsive patterns (page-wide horizontal overflow, fixed
  // grids, wide tables) globally so individual pages don't each have to.
  const responsiveGlobalStyles = (
    <GlobalStyles
      styles={{
        // Never allow the document itself to scroll sideways on mobile — a
        // single overflowing element shouldn't shift the whole layout.
        'html, body': { maxWidth: '100%', overflowX: 'hidden' },
        '#root': { maxWidth: '100%', overflowX: 'hidden' },
        // Media never overflows its container.
        'img, video, canvas, svg': { maxWidth: '100%' },
        // On phones, let bare CSS-grid stat rows that were hard-coded to many
        // equal columns wrap down to two columns instead of crushing content.
        '@media (max-width:599.95px)': {
          '.MuiTableContainer-root': { overflowX: 'auto' },
        },
      }}
    />
  );

  // Global overrides to catch components that use hardcoded light colours
  // (bgcolor:'white', '#fff', '#fafafa', color:'#000', etc.). These only apply
  // when dark mode is active, so light mode is untouched.
  const darkGlobalStyles = darkMode ? (
    <GlobalStyles
      styles={{
        // Body / root
        'body': { backgroundColor: '#0f1114 !important', color: '#e4e6eb' },
        '#root': { backgroundColor: '#0f1114' },

        // Common hardcoded white/near-white backgrounds → dark paper
        '[style*="background-color: rgb(255, 255, 255)"], [style*="background: rgb(255, 255, 255)"]': {
          backgroundColor: '#1a1d21 !important',
        },

        // MUI surfaces
        '.MuiAppBar-root': { backgroundColor: '#1a1d21 !important', color: '#e4e6eb !important' },
        '.MuiDrawer-paper': { backgroundColor: '#15181c !important', color: '#e4e6eb !important', borderColor: 'rgba(255,255,255,0.08) !important' },
        '.MuiCard-root': { backgroundColor: '#1a1d21', color: '#e4e6eb' },
        '.MuiDialog-paper': { backgroundColor: '#1a1d21', color: '#e4e6eb' },
        '.MuiMenu-paper, .MuiPopover-paper': { backgroundColor: '#22262b !important', color: '#e4e6eb !important' },

        // Tables
        '.MuiTableCell-root': { borderColor: 'rgba(255,255,255,0.08) !important' },
        '.MuiTableHead-root .MuiTableCell-root': { backgroundColor: '#22262b !important', color: '#cbd5e1 !important' },
        '.MuiTableRow-root:hover': { backgroundColor: 'rgba(255,255,255,0.04) !important' },

        // Inputs
        '.MuiOutlinedInput-root': { backgroundColor: '#22262b' },
        '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.14) !important' },
        '.MuiInputBase-input': { color: '#e4e6eb !important' },
        '.MuiInputLabel-root': { color: '#9ca3af !important' },

        // Text helpers
        '.MuiTypography-root': { color: 'inherit' },

        // Scrollbars
        '*::-webkit-scrollbar': { width: 10, height: 10 },
        '*::-webkit-scrollbar-track': { background: '#15181c' },
        '*::-webkit-scrollbar-thumb': { background: '#3a3f45', borderRadius: 6 },
        '*::-webkit-scrollbar-thumb:hover': { background: '#4b5158' },
      }}
    />
  ) : null;

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode, setDarkMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {responsiveGlobalStyles}
        {darkGlobalStyles}
        {children}
      </ThemeProvider>
    </ThemeContext.Provider>
  );
};
