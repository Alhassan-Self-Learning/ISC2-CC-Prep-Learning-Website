import { createContext } from 'react';

/** Lets a running assessment ask the app shell to hide the site navigation. */
export const FocusModeContext = createContext<(on: boolean) => void>(() => {});
