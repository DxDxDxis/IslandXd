/**
 * @file PinPad.tsx
 * @description 配对码输入：以点击为主通道，物理键盘为可选增强
 * @description 灵动岛窗口 focusable:false，拿不到键盘焦点，因此不能依赖 <input> 的原生输入
 */

import { useEffect } from 'react';

import { Icon } from './Icon';
import { PAIRING_PIN_LENGTH, appendPinDigit, backspacePin } from '../../shared/softbus';

export interface PinPadProps {
  value: string;
  onChange(next: string): void;
  disabled?: boolean;
}

const KEYS: Array<string> = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinPad({ value, onChange, disabled = false }: PinPadProps): JSX.Element {
  useEffect(() => {
    if (disabled) return undefined;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Backspace') {
        event.preventDefault();
        onChange(backspacePin(value));
        return;
      }
      if (event.key.length === 1) onChange(appendPinDigit(value, event.key));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, onChange, value]);

  const cells = Array.from({ length: PAIRING_PIN_LENGTH }, (_unused, index) => value[index] ?? '');

  return (
    <div className="pinpad">
      <div className="pinpad-cells" role="group" aria-label="配对码">
        {cells.map((digit, index) => (
          <span className="pinpad-cell" key={index} data-filled={digit.length > 0}>
            {digit}
          </span>
        ))}
      </div>

      <div className="pinpad-keys">
        {KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            className="pinpad-key"
            disabled={disabled}
            onClick={() => onChange(appendPinDigit(value, digit))}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          className="pinpad-key pinpad-key-wide"
          disabled={disabled}
          onClick={() => onChange('')}
        >
          清空
        </button>
        <button
          type="button"
          className="pinpad-key"
          disabled={disabled}
          onClick={() => onChange(appendPinDigit(value, '0'))}
        >
          0
        </button>
        <button
          type="button"
          className="pinpad-key"
          disabled={disabled}
          aria-label="退格"
          onClick={() => onChange(backspacePin(value))}
        >
          <Icon name="delete-left" size={14} />
        </button>
      </div>

      <p className="pinpad-hint">点击数字输入，键盘可用时也可直接键入</p>
    </div>
  );
}
