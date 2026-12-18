import { createContext, useContext } from 'react'
import type { DecorationTheme } from './seasonalTheme'

/** The active seasonal theme, or null for none. Without a provider (tests, login page) nothing is decorated. */
export const DecorationContext = createContext<DecorationTheme | null>(null)

export const useDecorationTheme = () => useContext(DecorationContext)
