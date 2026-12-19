import { type ComponentProps, useEffect, useState } from 'react';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { acquisitionDateTextSchema } from '@/types/form.schema';

import preview from '../../../.storybook/preview';
import { DatePicker } from './date-picker';
import { FormField } from './form-field';

function Preview({
  value: initial,
  onValueChange,
  integration = false,
  ...props
}: ComponentProps<typeof DatePicker> & { integration?: boolean }) {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState<string>();
  useEffect(() => {
    setValue(initial);
    setSubmitted(undefined);
  }, [initial]);
  const result = acquisitionDateTextSchema.safeParse(value);
  return (
    <form
      className="grid w-84 max-w-[90vw] gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setTouched(true);
        setSubmitted(result.success ? (result.data ?? 'Blank') : undefined);
      }}
    >
      <FormField
        label="Acquisition date (optional)"
        help="Leave blank to use today's date in UTC."
        error={touched ? result.error?.issues[0]?.message : undefined}
      >
        {(control) => (
          <DatePicker
            {...props}
            {...control}
            value={value}
            onValueChange={(next) => {
              setValue(next);
              setSubmitted(undefined);
              onValueChange(next);
            }}
            onBlur={() => setTouched(true)}
          />
        )}
      </FormField>
      {integration && (
        <>
          <button type="submit">Submit</button>
          <button
            type="button"
            onClick={() => {
              setValue(initial);
              setSubmitted(undefined);
              setTouched(false);
            }}
          >
            Reset
          </button>
          <output>{submitted}</output>
        </>
      )}
    </form>
  );
}

const meta = preview.meta({
  component: DatePicker,
  render: (args) => <Preview {...args} />,
  args: { value: '', disabled: false, onValueChange: fn() },
  argTypes: {
    value: { control: 'text', description: 'Enter MM/DD/YYYY or leave blank.' },
    disabled: { control: 'boolean' },
    onValueChange: { table: { disable: true } },
    onBlur: { table: { disable: true } },
  },
  parameters: { layout: 'centered', controls: { include: ['value', 'disabled'] } },
});

export const Empty = meta.story({
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Submit')).not.toBeInTheDocument();
    await expect(canvas.queryByText('Reset')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('status')).not.toBeInTheDocument();
  },
});

export const Disabled = meta.story({
  args: { value: '02/20/2020', disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toBeDisabled();
    await expect(canvas.getByRole('button', { name: /Change date/ })).toBeDisabled();
  },
});

export const Filled = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox');
    await userEvent.click(input);
    await userEvent.paste('02292000');
    await expect(input).toHaveValue('02/29/2000');
    await userEvent.keyboard('{Backspace}');
    await expect(input).toHaveValue('02/29/200');
    await userEvent.keyboard('0{Home}{Delete}0');
    await expect(input).toHaveValue('02/29/2000');
  },
});

export const Invalid = meta.story({
  args: { value: '02/30/2020' },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox');
    await userEvent.click(input);
    await userEvent.tab();
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await userEvent.tab();
    await waitFor(() => expect(input).toHaveAccessibleDescription(/Enter a valid date/));
  },
});

export const Typing = meta.story({
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, '02292000');
    await expect(input).toHaveValue('02/29/2000');
  },
});

export const FormIntegration = meta.story({
  render: (args) => <Preview {...args} integration />,
  args: { value: '02/20/2020' },
  play: async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole('textbox');
    await userEvent.clear(input);
    await userEvent.type(input, '0229');
    await expect(input).toHaveValue('02/29');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('status')).toBeEmptyDOMElement();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await userEvent.keyboard('2000');
    await expect(args.onValueChange).toHaveBeenLastCalledWith('02/29/2000');
    await expect(input).toHaveAttribute('aria-invalid', 'false');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('2000-02-29');
    await userEvent.click(canvas.getByText('Reset'));
    await expect(input).toHaveValue('02/20/2020');
    await userEvent.clear(input);
    await userEvent.click(canvas.getByText('Submit'));
    await expect(canvas.getByRole('status')).toHaveTextContent('Blank');
    await userEvent.click(canvas.getByText('Reset'));
  },
});

export const CalendarOpen = meta.story({
  args: { value: '02/20/2020' },
  play: async ({ canvas, userEvent, args }) => {
    const trigger = canvas.getByRole('button', { name: /Change date/ });
    await userEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('button', { name: /February 20, 2020/ })).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(args.onValueChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.getByRole('button', { name: /February 20, 2020/ })).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(args.onValueChange).toHaveBeenCalledWith('02/21/2020');
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole('textbox'));
    await expect(canvas.getByRole('textbox')).toHaveFocus();
    await userEvent.click(trigger);
  },
});
