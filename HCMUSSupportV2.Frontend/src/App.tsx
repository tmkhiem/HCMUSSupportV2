import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { createQueryClient } from './app/queryClient'
import { routes } from './app/routes'
import { AuthProvider } from './auth/AuthProvider'
import { theme } from './theme'
import { DecorationProvider } from './ui/decorations'

const queryClient = createQueryClient()
const router = createBrowserRouter(routes)

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AuthProvider>
          <DecorationProvider>
            <RouterProvider router={router} />
          </DecorationProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
