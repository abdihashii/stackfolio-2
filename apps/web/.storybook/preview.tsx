import { definePreview } from '@storybook/tanstack-react'
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import '../src/styles/app.css';

export default definePreview({
  tags: ['autodocs'],
  addons: [addonA11y(), addonDocs()],
  decorators: [function WithQueryClient(Story) {
    const [client] = useState(() => new QueryClient());
    return <QueryClientProvider client={client}><Story /></QueryClientProvider>;
  }],
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },
  },
});