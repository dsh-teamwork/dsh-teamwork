import { describe, expect, it } from 'vitest';
import { phonePresets } from '../src/phone-session';

describe('phone preset catalog', () => {
  const row={id:'review',name:'Review',isDefault:false};
  it('offers DSH\'s own presets by their native ids', () => {
    expect(phonePresets([row])).toEqual([{id:'review',name:'Review',description:'',isDefault:false,blocked:null}]);
  });
  it('blocks a preset that failed to load', () => {
    expect(phonePresets([{...row,broken:'activation failed'}])[0]!.blocked).toBe('preset_unavailable');
  });
});
