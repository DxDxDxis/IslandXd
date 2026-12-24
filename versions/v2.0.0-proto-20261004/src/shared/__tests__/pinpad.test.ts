/**
 * @file pinpad.test.ts
 * @description 配对码输入状态机测试：灵动岛窗口 focusable:false，配对必须靠点击完成
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PAIRING_PIN_LENGTH,
  appendPinDigit,
  backspacePin,
  isPinComplete,
  pinsMatch,
} from '../softbus';

describe('pin input', () => {
  it('appends digits', () => {
    assert.equal(appendPinDigit('', '1'), '1');
    assert.equal(appendPinDigit('1', '2'), '12');
  });

  it('stops at the pin length', () => {
    let pin = '';
    for (const digit of '1234567890') pin = appendPinDigit(pin, digit);
    assert.equal(pin, '123456');
    assert.equal(pin.length, PAIRING_PIN_LENGTH);
  });

  it('rejects non digits', () => {
    assert.equal(appendPinDigit('12', 'a'), '12');
    assert.equal(appendPinDigit('12', ''), '12');
    assert.equal(appendPinDigit('12', '10'), '12');
    assert.equal(appendPinDigit('12', ' '), '12');
  });

  it('backspaces', () => {
    assert.equal(backspacePin('123'), '12');
    assert.equal(backspacePin('1'), '');
    assert.equal(backspacePin(''), '');
  });

  it('knows when the pin is complete', () => {
    assert.equal(isPinComplete('12345'), false);
    assert.equal(isPinComplete('123456'), true);
    assert.equal(isPinComplete('1234567'), false);
  });

  it('feeds a full pin into the matcher', () => {
    let pin = '';
    for (const digit of '908172') pin = appendPinDigit(pin, digit);
    assert.equal(isPinComplete(pin), true);
    assert.equal(pinsMatch('908172', pin), true);
  });

  it('can be corrected with backspace', () => {
    let pin = '123455';
    pin = backspacePin(pin);
    pin = appendPinDigit(pin, '6');
    assert.equal(pinsMatch('123456', pin), true);
  });
});
